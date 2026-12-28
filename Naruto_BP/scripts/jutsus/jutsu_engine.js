import { system, world } from "@minecraft/server";
import { PLAYER_DP, WORLD_DP } from "../config/constants.js";
import { consumeChakra, markCombatActivity } from "../chakra.js";
import {
    getClanCooldownMultiplier,
    getClanMaxClones
} from "../clans/clan_passives.js";
import { getEquipmentCooldownMultiplier } from "../items/equipment_system.js";
import {
    findSafeTeleportSpot,
    isLowMobileMode,
    parseJsonSafe
} from "../utils/helpers.js";
import { getPlayerJsonArray, getPlayerSettings } from "../utils/storage.js";
import { computeJutsuDamage, ensurePlayerActiveElement, getPlayerElements } from "./elements.js";
import { JUTSU_REGISTRY, getJutsuById } from "./jutsu_registry.js";
import { placeTemporaryBlock, processTempBlocksTick } from "./temp_blocks.js";

/** @type {Map<string, Map<string, number>>} playerId -> (jutsuId -> readyTick) */
const cooldownMap = new Map();
/** @type {Map<string, number>} playerId -> expireTick */
const chidoriChargeMap = new Map();
/** @type {Map<string, number>} playerId -> expireTick */
const autoSubCooldownMap = new Map();
/** @type {Array<{ dimId: string, x: number, y: number, z: number, ownerId: string, detonateTick: number, jutsuDef: any }>} */
const delayedSpells = [];
/** @type {Array<{ entityId: string, ownerId: string, kind: "shadow" | "lightning", expireTick: number, lastPos: {x:number,y:number,z:number}, dimId: string }>} */
const activeClones = [];
/** @type {Set<string>} */
const guardedJutsuHit = new Set();

let jutsuHooksRegistered = false;

export function getJutsuCooldownRemaining(playerId, jutsuId, currentTick = system.currentTick) {
    const map = cooldownMap.get(playerId);
    if (!map) {
        return 0;
    }
    const ready = map.get(jutsuId) ?? 0;
    return Math.max(0, ready - currentTick);
}

function setJutsuCooldown(player, jutsuDef, currentTick) {
    const rankIndex = Number(player.getDynamicProperty(PLAYER_DP.RANK_INDEX) ?? 0);
    const rankCd = rankIndex >= 5 ? 0.80 : 1.0;
    const cdMult = Math.max(
        0.55,
        rankCd * getClanCooldownMultiplier(player) * getEquipmentCooldownMultiplier(player)
    );
    const ticks = Math.max(20, Math.round(jutsuDef.cooldownTicks * cdMult));
    let map = cooldownMap.get(player.id);
    if (!map) {
        map = new Map();
        cooldownMap.set(player.id, map);
    }
    map.set(jutsuDef.id, currentTick + ticks);
    return ticks;
}

export function getUnlockedJutsus(player) {
    const arr = getPlayerJsonArray(player, PLAYER_DP.UNLOCKED_JUTSUS);
    const set = new Set(["naruto:shunshin", "naruto:substitution"]);
    for (const id of arr) {
        if (typeof id === "string" && JUTSU_REGISTRY[id]) {
            set.add(id);
        }
    }
    return set;
}

export function unlockJutsuForPlayer(player, jutsuId) {
    const def = getJutsuById(jutsuId);
    if (!def) {
        return false;
    }
    const set = getUnlockedJutsus(player);
    set.add(def.id);
    player.setDynamicProperty(PLAYER_DP.UNLOCKED_JUTSUS, JSON.stringify([...set]));
    return true;
}

export function canPlayerUnlockJutsu(player, jutsuDef) {
    const rankIndex = Number(player.getDynamicProperty(PLAYER_DP.RANK_INDEX) ?? 0);
    if (rankIndex < jutsuDef.minRank) {
        return { ok: false, reason: `Cần cấp bậc cao hơn (Rank ${jutsuDef.minRank}).` };
    }
    if (jutsuDef.element && jutsuDef.element !== "none") {
        const elems = getPlayerElements(player);
        if (!elems.includes(jutsuDef.element)) {
            return { ok: false, reason: "Chưa mở hệ nguyên tố này (dùng Giấy Quỳ Chakra)." };
        }
    }
    if (jutsuDef.requireJutsu && !getUnlockedJutsus(player).has(jutsuDef.requireJutsu)) {
        const req = getJutsuById(jutsuDef.requireJutsu);
        return { ok: false, reason: `Cần mở khóa ${req?.name ?? jutsuDef.requireJutsu} trước.` };
    }
    return { ok: true, reason: "" };
}

export function unlockAllJutsusAndElementsForTest(player) {
    player.setDynamicProperty(
        PLAYER_DP.ELEMENTS,
        JSON.stringify(["fire", "water", "wind", "lightning", "earth"])
    );
    player.setDynamicProperty(PLAYER_DP.ACTIVE_ELEMENT, "fire");
    player.setDynamicProperty(
        PLAYER_DP.UNLOCKED_JUTSUS,
        JSON.stringify(Object.keys(JUTSU_REGISTRY))
    );
}

function safePlaySound(player, soundId, opts = { volume: 0.75, pitch: 1.0 }) {
    try {
        player.playSound(soundId, opts);
    } catch {
        // Fallback nếu âm thanh không tồn tại
    }
}

function spawnParticleSafe(dim, particleId, loc, fallbackId = "minecraft:basic_smoke_particle") {
    try {
        dim.spawnParticle(particleId, loc);
    } catch {
        try {
            dim.spawnParticle(fallbackId, loc);
        } catch {
            // Bỏ qua lỗi hạt
        }
    }
}

function isTargetAllowed(caster, target) {
    if (!target?.isValid || target.id === caster.id) {
        return false;
    }
    if (target.typeId === "minecraft:item" || target.typeId === "minecraft:xp_orb" || target.typeId === "minecraft:armor_stand") {
        return false;
    }
    // Bỏ qua phân thân của chính mình
    if (target.hasTag?.("naruto:clone") && target.hasTag?.(`owner:${caster.id}`)) {
        return false;
    }
    if (target.typeId === "minecraft:player") {
        const allowFf = Boolean(world.getDynamicProperty(WORLD_DP.FRIENDLY_FIRE));
        if (!allowFf) {
            return false;
        }
    }
    return true;
}

function dealJutsuDamage(caster, target, jutsuDef, baseDamage, opts = {}) {
    if (!isTargetAllowed(caster, target) || guardedJutsuHit.has(target.id)) {
        return 0;
    }
    const calc = computeJutsuDamage(caster, target, jutsuDef, baseDamage);
    guardedJutsuHit.add(target.id);
    try {
        target.applyDamage(calc.damage, {
            cause: jutsuDef.element === "lightning" ? "lightning" : jutsuDef.element === "fire" ? "fire" : "entityAttack",
            damagingEntity: caster
        });
    } catch {
        try {
            target.applyDamage(calc.damage);
        } catch {
            // Bỏ qua entity bất tử
        }
    } finally {
        guardedJutsuHit.delete(target.id);
    }

    if (opts.knockback && opts.dir) {
        try {
            target.applyKnockback(
                { x: opts.dir.x * opts.knockback, z: opts.dir.z * opts.knockback },
                opts.lift ?? 0.35
            );
        } catch {
            // Fallback không ném lỗi nếu entity không hỗ trợ knockback
        }
    }
    if (opts.fireSeconds) {
        try {
            target.setOnFire(opts.fireSeconds, true);
        } catch {
            // Bỏ qua
        }
    }
    if (opts.extinguish) {
        try {
            target.extinguishFire(true);
        } catch {
            // Bỏ qua
        }
    }
    if (Array.isArray(opts.effects)) {
        for (const eff of opts.effects) {
            try {
                target.addEffect(eff.id, eff.ticks, {
                    amplifier: eff.amp ?? 0,
                    showParticles: false
                });
            } catch {
                // Bỏ qua
            }
        }
    }

    // Lôi Độn lan điện 3 block khi mục tiêu dính nước hoặc trời mưa
    if (jutsuDef.element === "lightning" && !opts.noChain) {
        const w = String(caster.dimension.getWeather?.() ?? "").toLowerCase();
        if (target.isInWater || w === "rain" || w === "thunder") {
            const chainTargets = caster.dimension.getEntities({
                location: target.location,
                maxDistance: 3.5,
                excludeFamilies: ["inanimate"]
            });
            for (const ct of chainTargets) {
                if (ct.id !== target.id && isTargetAllowed(caster, ct)) {
                    dealJutsuDamage(caster, ct, jutsuDef, baseDamage * 0.45, {
                        noChain: true,
                        effects: [{ id: "slowness", ticks: 25, amp: 1 }]
                    });
                }
            }
        }
    }

    if (target.typeId === "minecraft:player") {
        markCombatActivity(target.id, system.currentTick);
    }
    markCombatActivity(caster.id, system.currentTick);
    return calc.damage;
}

function getHorizontalBasis(dir) {
    const len = Math.hypot(dir.x, dir.z) || 1;
    const fx = dir.x / len;
    const fz = dir.z / len;
    return {
        fx,
        fz,
        rx: -fz,
        rz: fx
    };
}

function placeDefensiveWall(player, materialTypeId, durationTicks, currentTick) {
    const dir = player.getViewDirection();
    const { fx, fz, rx, rz } = getHorizontalBasis(dir);
    const origin = player.location;
    const baseDist = 2.6;
    let placed = 0;
    for (let side = -2; side <= 2; side++) {
        for (let h = 0; h <= 2; h++) {
            const pos = {
                x: Math.floor(origin.x + fx * baseDist + rx * side),
                y: Math.floor(origin.y + h),
                z: Math.floor(origin.z + fz * baseDist + rz * side)
            };
            if (placeTemporaryBlock(player.dimension, pos, materialTypeId, durationTicks, currentTick, true)) {
                placed++;
            }
        }
    }
    return placed;
}

function performLinearRayJutsu(player, jutsuDef, opts) {
    const dim = player.dimension;
    const start = player.getHeadLocation();
    const dir = player.getViewDirection();
    const low = isLowMobileMode();
    const hitIds = new Set();
    const step = 1.0;
    let hits = 0;

    for (let d = 1.2; d <= jutsuDef.range; d += step) {
        const pt = {
            x: start.x + dir.x * d,
            y: start.y + dir.y * d,
            z: start.z + dir.z * d
        };
        if (!low || Math.floor(d) % 2 === 0) {
            spawnParticleSafe(dim, jutsuDef.particle, pt, opts.fallbackParticle);
        }
        const near = dim.getEntities({
            location: pt,
            maxDistance: opts.hitRadius ?? 1.8,
            excludeFamilies: ["inanimate"]
        });
        for (const entity of near) {
            if (hitIds.has(entity.id) || !isTargetAllowed(player, entity)) {
                continue;
            }
            hitIds.add(entity.id);
            dealJutsuDamage(player, entity, jutsuDef, opts.damage ?? jutsuDef.damage, {
                dir,
                knockback: opts.knockback ?? 0.6,
                lift: opts.lift ?? 0.25,
                fireSeconds: opts.fireSeconds,
                extinguish: opts.extinguish,
                effects: opts.effects
            });
            hits++;
            if (opts.stopOnFirstHit) {
                return { hits, endPoint: pt };
            }
        }
        try {
            const blk = dim.getBlock(pt);
            if (blk && !blk.isAir && !blk.isLiquid && !blk.typeId.includes("grass")) {
                return { hits, endPoint: pt };
            }
        } catch {
            return { hits, endPoint: pt };
        }
    }

    return {
        hits,
        endPoint: {
            x: start.x + dir.x * jutsuDef.range,
            y: start.y + dir.y * jutsuDef.range,
            z: start.z + dir.z * jutsuDef.range
        }
    };
}

function spawnNinjaClone(player, kind, currentTick) {
    const dim = player.dimension;
    const maxClones = kind === "lightning" ? 1 : getClanMaxClones(player);
    // Xóa phân thân cũ vượt quá giới hạn
    const existing = activeClones.filter((c) => c.ownerId === player.id && c.kind === kind);
    while (existing.length >= maxClones) {
        const oldest = existing.shift();
        if (oldest) {
            try {
                const e = world.getEntity(oldest.entityId);
                e?.remove();
            } catch {
                // Bỏ qua
            }
            const idx = activeClones.indexOf(oldest);
            if (idx >= 0) activeClones.splice(idx, 1);
        }
    }

    const dir = player.getViewDirection();
    const { rx, rz } = getHorizontalBasis(dir);
    const toSpawn = kind === "lightning" ? 1 : maxClones;
    let count = 0;

    for (let i = 0; i < toSpawn; i++) {
        const offset = (i - (toSpawn - 1) / 2) * 1.8;
        const pos = findSafeTeleportSpot(dim, {
            x: player.location.x + dir.x * 1.5 + rx * offset,
            y: player.location.y,
            z: player.location.z + dir.z * 1.5 + rz * offset
        }) ?? player.location;

        try {
            const clone = dim.spawnEntity("minecraft:wolf", pos);
            clone.nameTag = kind === "lightning"
                ? `§eLôi Phân Thân §7(${player.name})`
                : `§bPhân Thân §7(${player.name})`;
            clone.addTag("naruto:clone");
            clone.addTag(`naruto:clone_${kind}`);
            clone.addTag(`owner:${player.id}`);
            try {
                const tameable = clone.getComponent("minecraft:tameable");
                if (tameable && typeof tameable.tame === "function") {
                    tameable.tame(player);
                }
            } catch {
                // Fallback nếu entity chưa sẵn sàng
            }
            clone.addEffect("speed", 600, { amplifier: 1, showParticles: false });
            clone.addEffect("strength", 600, { amplifier: kind === "lightning" ? 1 : 0, showParticles: false });
            if (kind === "shadow") {
                clone.addEffect("resistance", 600, { amplifier: 0, showParticles: false });
            }
            spawnParticleSafe(dim, kind === "lightning" ? "naruto:lightning_arc" : "naruto:substitution_puff", pos);
            activeClones.push({
                entityId: clone.id,
                ownerId: player.id,
                kind,
                expireTick: currentTick + (kind === "lightning" ? 400 : 600),
                lastPos: { x: pos.x, y: pos.y, z: pos.z },
                dimId: dim.id
            });
            count++;
        } catch {
            // Bỏ qua nếu không spawn được ở vị trí này
        }
    }
    return count;
}

function detonateLightningClone(cloneEntry) {
    const dim = world.getDimension(cloneEntry.dimId);
    const owner = world.getAllPlayers().find((p) => p.id === cloneEntry.ownerId);
    const pos = cloneEntry.lastPos;
    spawnParticleSafe(dim, "naruto:lightning_arc", { x: pos.x, y: pos.y + 0.8, z: pos.z });
    try {
        dim.playSound("ambient.weather.thunder", pos);
    } catch {
        // Bỏ qua
    }
    const def = JUTSU_REGISTRY["naruto:lightning_clone"];
    const targets = dim.getEntities({ location: pos, maxDistance: 4.5, excludeFamilies: ["inanimate"] });
    for (const t of targets) {
        if (owner && isTargetAllowed(owner, t)) {
            dealJutsuDamage(owner, t, def, def.damage, {
                effects: [
                    { id: "slowness", ticks: 40, amp: 3 },
                    { id: "mining_fatigue", ticks: 40, amp: 2 }
                ]
            });
        } else if (!owner && t.typeId !== "minecraft:player") {
            try {
                t.applyDamage(def.damage);
            } catch {
                // Bỏ qua
            }
        }
    }
}

function executeJutsu(player, jutsuDef, currentTick) {
    const dim = player.dimension;
    const origin = player.location;
    const head = player.getHeadLocation();
    const dir = player.getViewDirection();
    const low = isLowMobileMode();

    switch (jutsuDef.kind) {
        case "shunshin": {
            let dest = null;
            for (let dist = 10; dist >= 3; dist -= 1) {
                const candidate = {
                    x: origin.x + dir.x * dist,
                    y: origin.y + Math.max(0, dir.y * dist * 0.45),
                    z: origin.z + dir.z * dist
                };
                const safe = findSafeTeleportSpot(dim, candidate);
                if (safe) {
                    dest = safe;
                    break;
                }
            }
            if (!dest) {
                player.sendMessage("§e[Nhẫn Thuật] §fKhông tìm được vị trí trống phía trước.");
                return false;
            }
            if (!low) spawnParticleSafe(dim, jutsuDef.particle, { x: origin.x, y: origin.y + 1, z: origin.z });
            player.teleport(dest, { dimension: dim, keepVelocity: false });
            if (!low) spawnParticleSafe(dim, jutsuDef.particle, { x: dest.x, y: dest.y + 1, z: dest.z });
            safePlaySound(player, jutsuDef.sound, { volume: 0.45, pitch: 1.5 });
            return true;
        }

        case "substitution": {
            const backPos = {
                x: origin.x - dir.x * 5,
                y: origin.y + 0.5,
                z: origin.z - dir.z * 5
            };
            const safe = findSafeTeleportSpot(dim, backPos);
            placeTemporaryBlock(dim, origin, "minecraft:oak_log", 120, currentTick, true);
            if (!low) spawnParticleSafe(dim, jutsuDef.particle, { x: origin.x, y: origin.y + 1, z: origin.z }, "minecraft:large_explosion");
            if (safe) player.teleport(safe, { dimension: dim, keepVelocity: false });
            player.addEffect("speed", 60, { amplifier: 1, showParticles: false });
            player.addEffect("resistance", 40, { amplifier: 2, showParticles: false });
            safePlaySound(player, jutsuDef.sound, { volume: 0.8, pitch: 0.7 });
            return true;
        }

        case "hiraishin": {
            const marks = parseJsonSafe(player.getDynamicProperty(PLAYER_DP.HIRAISHIN_MARKS), []);
            if (!Array.isArray(marks) || marks.length === 0) {
                player.sendMessage("§e[Phi Lôi Thần] §fBạn chưa khắc ấn nào! Hãy dùng Kunai Phi Lôi Thần để đánh dấu trước.");
                return false;
            }
            const target = marks[marks.length - 1];
            const targetDim = world.getDimension(target.dim ?? dim.id);
            if (!low) spawnParticleSafe(dim, jutsuDef.particle, { x: origin.x, y: origin.y + 1, z: origin.z });
            player.teleport({ x: target.x, y: target.y, z: target.z }, { dimension: targetDim, keepVelocity: false });
            if (!low) spawnParticleSafe(targetDim, jutsuDef.particle, { x: target.x, y: target.y + 1, z: target.z });
            safePlaySound(player, jutsuDef.sound, { volume: 0.7, pitch: 1.7 });
            return true;
        }

        case "fireball": {
            const res = performLinearRayJutsu(player, jutsuDef, {
                hitRadius: 2.2,
                stopOnFirstHit: true,
                knockback: 0.7,
                fireSeconds: 4,
                fallbackParticle: "minecraft:basic_flame_particle"
            });
            const ep = res.endPoint;
            const targets = dim.getEntities({ location: ep, maxDistance: jutsuDef.radius, excludeFamilies: ["inanimate"] });
            for (const t of targets) {
                dealJutsuDamage(player, t, jutsuDef, jutsuDef.damage, {
                    dir,
                    knockback: 0.8,
                    fireSeconds: 4
                });
            }
            // Sưởi ấm vùng 5 block trong Bão tuyết
            const warmPlayers = dim.getPlayers({ location: ep, maxDistance: 5 });
            for (const wp of warmPlayers) {
                const cold = Number(wp.getDynamicProperty(PLAYER_DP.COLD_LEVEL) ?? 0);
                if (cold > 0) {
                    wp.setDynamicProperty(PLAYER_DP.COLD_LEVEL, Math.max(0, cold - 35));
                }
            }
            spawnParticleSafe(dim, jutsuDef.particle, ep, "minecraft:large_explosion");
            safePlaySound(player, jutsuDef.sound, { volume: 0.8, pitch: 0.9 });
            return true;
        }

        case "phoenix_flower": {
            const { rx, rz } = getHorizontalBasis(dir);
            const spreads = [-0.28, -0.14, 0, 0.14, 0.28];
            for (const s of spreads) {
                const sdir = { x: dir.x + rx * s, y: dir.y, z: dir.z + rz * s };
                for (let d = 1.5; d <= jutsuDef.range; d += 1.5) {
                    const pt = { x: head.x + sdir.x * d, y: head.y + sdir.y * d, z: head.z + sdir.z * d };
                    if (!low) spawnParticleSafe(dim, jutsuDef.particle, pt, "minecraft:basic_flame_particle");
                    const hit = dim.getEntities({ location: pt, maxDistance: 1.5, excludeFamilies: ["inanimate"] })
                        .find((e) => isTargetAllowed(player, e));
                    if (hit) {
                        dealJutsuDamage(player, hit, jutsuDef, jutsuDef.damage, { fireSeconds: 3, knockback: 0.3, dir: sdir });
                        break;
                    }
                }
            }
            safePlaySound(player, jutsuDef.sound, { volume: 0.8, pitch: 1.2 });
            return true;
        }

        case "ash_pile_burning": {
            const center = { x: origin.x + dir.x * 3, y: origin.y + 0.5, z: origin.z + dir.z * 3 };
            const near = dim.getEntities({ location: center, maxDistance: jutsuDef.radius, excludeFamilies: ["inanimate"] });
            for (const t of near) {
                if (isTargetAllowed(player, t)) {
                    try {
                        t.addEffect("blindness", 60, { amplifier: 0, showParticles: false });
                    } catch {
                        // Bỏ qua
                    }
                }
            }
            for (let i = 0; i < (low ? 4 : 8); i++) {
                const a = (i / 8) * Math.PI * 2;
                spawnParticleSafe(dim, "minecraft:basic_smoke_particle", {
                    x: center.x + Math.cos(a) * 2.5,
                    y: center.y + 1,
                    z: center.z + Math.sin(a) * 2.5
                });
            }
            delayedSpells.push({
                dimId: dim.id,
                x: center.x,
                y: center.y,
                z: center.z,
                ownerId: player.id,
                detonateTick: currentTick + 30,
                jutsuDef
            });
            safePlaySound(player, jutsuDef.sound, { volume: 0.8, pitch: 0.8 });
            return true;
        }

        case "majestic_flame": {
            const { rx, rz } = getHorizontalBasis(dir);
            const hitIds = new Set();
            for (let d = 1.5; d <= jutsuDef.range; d += 1.2) {
                const width = 0.8 + d * 0.35;
                for (let s = -width; s <= width; s += 1.2) {
                    const pt = { x: head.x + dir.x * d + rx * s, y: head.y + dir.y * d - 0.3, z: head.z + dir.z * d + rz * s };
                    if (!low || Math.abs(s) < 0.7) {
                        spawnParticleSafe(dim, jutsuDef.particle, pt, "minecraft:basic_flame_particle");
                    }
                    const near = dim.getEntities({ location: pt, maxDistance: 1.6, excludeFamilies: ["inanimate"] });
                    for (const t of near) {
                        if (!hitIds.has(t.id) && isTargetAllowed(player, t)) {
                            hitIds.add(t.id);
                            dealJutsuDamage(player, t, jutsuDef, jutsuDef.damage, { dir, knockback: 0.9, fireSeconds: 6 });
                        }
                    }
                }
            }
            safePlaySound(player, jutsuDef.sound, { volume: 0.9, pitch: 0.85 });
            return true;
        }

        case "water_dragon": {
            performLinearRayJutsu(player, jutsuDef, {
                hitRadius: 2.1,
                knockback: 1.2,
                lift: 0.35,
                extinguish: true,
                effects: [{ id: "slowness", ticks: 40, amp: 0 }],
                fallbackParticle: "minecraft:water_splash_particle"
            });
            safePlaySound(player, jutsuDef.sound, { volume: 0.9, pitch: 0.8 });
            return true;
        }

        case "water_wall": {
            placeDefensiveWall(player, "minecraft:water", 120, currentTick);
            spawnParticleSafe(dim, jutsuDef.particle, { x: origin.x + dir.x * 2.5, y: origin.y + 1.5, z: origin.z + dir.z * 2.5 });
            safePlaySound(player, jutsuDef.sound, { volume: 0.9, pitch: 0.9 });
            return true;
        }

        case "water_prison": {
            const target = dim.getEntities({
                location: head,
                maxDistance: jutsuDef.range,
                excludeFamilies: ["inanimate"]
            })
                .filter((e) => isTargetAllowed(player, e))
                .sort((a, b) => {
                    const da = Math.hypot(a.location.x - head.x, a.location.z - head.z);
                    const db = Math.hypot(b.location.x - head.x, b.location.z - head.z);
                    return da - db;
                })[0];
            if (!target) {
                player.sendMessage("§e[Thủy Lao] §fKhông có mục tiêu nào trong tầm 6 block.");
                return false;
            }
            const durTicks = target.typeId === "minecraft:player" ? 40 : 80;
            const tl = target.location;
            for (let dx = -1; dx <= 1; dx++) {
                for (let dz = -1; dz <= 1; dz++) {
                    for (let dy = 0; dy <= 1; dy++) {
                        placeTemporaryBlock(dim, { x: tl.x + dx, y: tl.y + dy, z: tl.z + dz }, "minecraft:water", durTicks, currentTick, true);
                    }
                }
            }
            dealJutsuDamage(player, target, jutsuDef, jutsuDef.damage, {
                extinguish: true,
                effects: [{ id: "slowness", ticks: durTicks, amp: 4 }]
            });
            safePlaySound(player, jutsuDef.sound, { volume: 0.9, pitch: 0.9 });
            return true;
        }

        case "great_waterfall": {
            const near = dim.getEntities({ location: origin, maxDistance: jutsuDef.radius, excludeFamilies: ["inanimate"] });
            for (const t of near) {
                if (isTargetAllowed(player, t)) {
                    const dx = t.location.x - origin.x;
                    const dz = t.location.z - origin.z;
                    const len = Math.hypot(dx, dz) || 1;
                    dealJutsuDamage(player, t, jutsuDef, jutsuDef.damage, {
                        dir: { x: dx / len, z: dz / len },
                        knockback: 1.5,
                        lift: 0.4,
                        extinguish: true,
                        effects: [{ id: "slowness", ticks: 80, amp: 1 }]
                    });
                }
            }
            for (let i = 0; i < (low ? 6 : 12); i++) {
                const a = (i / 12) * Math.PI * 2;
                spawnParticleSafe(dim, jutsuDef.particle, { x: origin.x + Math.cos(a) * 4, y: origin.y + 1, z: origin.z + Math.sin(a) * 4 });
            }
            safePlaySound(player, jutsuDef.sound, { volume: 1.0, pitch: 0.7 });
            return true;
        }

        case "wind_blade": {
            performLinearRayJutsu(player, jutsuDef, {
                hitRadius: 1.6,
                stopOnFirstHit: true,
                knockback: 0.8,
                fallbackParticle: "minecraft:basic_smoke_particle"
            });
            safePlaySound(player, jutsuDef.sound, { volume: 0.8, pitch: 1.3 });
            return true;
        }

        case "great_breakthrough": {
            const { rx, rz } = getHorizontalBasis(dir);
            // Đẩy lùi quái, phản đạn mũi tên/shuriken và đánh lõi Lốc xoáy nếu có
            const allNear = dim.getEntities({ location: { x: origin.x + dir.x * 4, y: origin.y + 1, z: origin.z + dir.z * 4 }, maxDistance: 5.5 });
            for (const e of allNear) {
                if (e.id === player.id) continue;
                const tid = String(e.typeId ?? "");
                if (tid.includes("arrow") || tid.includes("snowball") || tid.includes("trident") || tid.includes("fireball")) {
                    try {
                        e.applyImpulse({ x: dir.x * 1.4, y: 0.25, z: dir.z * 1.4 });
                    } catch {
                        // Bỏ qua
                    }
                    continue;
                }
                if (tid === "naruto:tornado_core") {
                    const hits = Number(e.getDynamicProperty?.("naruto:wind_hits") ?? 0) + 1;
                    e.setDynamicProperty?.("naruto:wind_hits", hits);
                    if (hits >= 2) {
                        try {
                            e.remove();
                        } catch {
                            // Bỏ qua
                        }
                        player.sendMessage("§a[Phong Độn] §fBạn đã dùng Đại Đột Phá dập tan Lốc Xoáy!");
                    }
                    continue;
                }
                if (isTargetAllowed(player, e)) {
                    dealJutsuDamage(player, e, jutsuDef, jutsuDef.damage, { dir, knockback: 1.8, lift: 0.35 });
                }
            }
            for (let d = 1.5; d <= jutsuDef.range; d += 1.5) {
                spawnParticleSafe(dim, jutsuDef.particle, { x: head.x + dir.x * d + rx * (Math.random() - 0.5) * 2, y: head.y + dir.y * d, z: head.z + dir.z * d + rz * (Math.random() - 0.5) * 2 });
            }
            safePlaySound(player, jutsuDef.sound, { volume: 0.9, pitch: 1.1 });
            return true;
        }

        case "vacuum_wave": {
            const near = dim.getEntities({ location: origin, maxDistance: jutsuDef.range, excludeFamilies: ["inanimate"] });
            const fLen = Math.hypot(dir.x, dir.z) || 1;
            const fx = dir.x / fLen;
            const fz = dir.z / fLen;
            for (const t of near) {
                if (!isTargetAllowed(player, t)) continue;
                const dx = t.location.x - origin.x;
                const dz = t.location.z - origin.z;
                const len = Math.hypot(dx, dz) || 1;
                const dot = (dx * fx + dz * fz) / len;
                if (dot >= 0.5) { // cung 120 độ
                    dealJutsuDamage(player, t, jutsuDef, jutsuDef.damage, { dir: { x: dx / len, z: dz / len }, knockback: 1.1 });
                }
            }
            for (let a = -1; a <= 1; a += 0.35) {
                const cos = Math.cos(a);
                const sin = Math.sin(a);
                const rx = fx * cos - fz * sin;
                const rz = fx * sin + fz * cos;
                spawnParticleSafe(dim, jutsuDef.particle, { x: origin.x + rx * 4, y: origin.y + 1.2, z: origin.z + rz * 4 });
            }
            safePlaySound(player, jutsuDef.sound, { volume: 0.9, pitch: 1.35 });
            return true;
        }

        case "rasenshuriken": {
            const res = performLinearRayJutsu(player, jutsuDef, {
                hitRadius: 2.2,
                stopOnFirstHit: true,
                knockback: 1.0,
                fallbackParticle: "minecraft:large_explosion"
            });
            const ep = res.endPoint;
            const near = dim.getEntities({ location: ep, maxDistance: jutsuDef.radius, excludeFamilies: ["inanimate"] });
            for (const t of near) {
                if (isTargetAllowed(player, t)) {
                    dealJutsuDamage(player, t, jutsuDef, jutsuDef.damage, {
                        dir,
                        knockback: 1.4,
                        lift: 0.5,
                        effects: [{ id: "slowness", ticks: 60, amp: 2 }]
                    });
                }
            }
            for (let i = 0; i < (low ? 6 : 12); i++) {
                const a = (i / 12) * Math.PI * 2;
                spawnParticleSafe(dim, jutsuDef.particle, { x: ep.x + Math.cos(a) * 3.5, y: ep.y + 0.5, z: ep.z + Math.sin(a) * 3.5 });
            }
            safePlaySound(player, jutsuDef.sound, { volume: 1.0, pitch: 1.4 });
            return true;
        }

        case "chidori": {
            chidoriChargeMap.set(player.id, currentTick + 80); // 4s tụ sét
            player.addEffect("speed", 80, { amplifier: 1, showParticles: false });
            spawnParticleSafe(dim, jutsuDef.particle, { x: origin.x + dir.x * 1.1, y: origin.y + 1.2, z: origin.z + dir.z * 1.1 });
            safePlaySound(player, jutsuDef.sound, { volume: 0.7, pitch: 1.5 });
            player.sendMessage("§b[Chidori] §fĐã tụ Lôi Thiết trong 4s — đánh cận chiến mục tiêu tiếp theo để xuyên giáp!");
            return true;
        }

        case "chidori_stream": {
            const near = dim.getEntities({ location: origin, maxDistance: jutsuDef.radius, excludeFamilies: ["inanimate"] });
            for (const t of near) {
                if (isTargetAllowed(player, t)) {
                    dealJutsuDamage(player, t, jutsuDef, jutsuDef.damage, {
                        effects: [
                            { id: "slowness", ticks: 40, amp: 3 },
                            { id: "mining_fatigue", ticks: 40, amp: 2 }
                        ]
                    });
                }
            }
            for (let i = 0; i < (low ? 6 : 12); i++) {
                const a = (i / 12) * Math.PI * 2;
                spawnParticleSafe(dim, jutsuDef.particle, { x: origin.x + Math.cos(a) * 3.2, y: origin.y + 1, z: origin.z + Math.sin(a) * 3.2 });
            }
            safePlaySound(player, jutsuDef.sound, { volume: 0.85, pitch: 1.2 });
            return true;
        }

        case "lightning_clone": {
            const spawned = spawnNinjaClone(player, "lightning", currentTick);
            if (spawned === 0) {
                player.sendMessage("§e[Lôi Phân Thân] §fKhông thể triệu hồi phân thân tại đây.");
                return false;
            }
            safePlaySound(player, jutsuDef.sound, { volume: 0.8, pitch: 1.4 });
            return true;
        }

        case "black_lightning": {
            const targets = dim.getEntities({ location: origin, maxDistance: jutsuDef.range, excludeFamilies: ["inanimate"] })
                .filter((e) => isTargetAllowed(player, e))
                .sort((a, b) => Math.hypot(a.location.x - origin.x, a.location.z - origin.z) - Math.hypot(b.location.x - origin.x, b.location.z - origin.z))
                .slice(0, 3);
            if (targets.length === 0) {
                player.sendMessage("§e[Hắc Lôi] §fKhông có mục tiêu nào trong tầm 12 block.");
                return false;
            }
            for (const t of targets) {
                dealJutsuDamage(player, t, jutsuDef, jutsuDef.damage, {
                    effects: [{ id: "wither", ticks: 60, amp: 0 }, { id: "slowness", ticks: 40, amp: 2 }]
                });
                spawnParticleSafe(dim, jutsuDef.particle, { x: t.location.x, y: t.location.y + 1, z: t.location.z });
            }
            safePlaySound(player, jutsuDef.sound, { volume: 0.9, pitch: 0.6 });
            return true;
        }

        case "earth_wall": {
            placeDefensiveWall(player, "minecraft:stone", 160, currentTick);
            spawnParticleSafe(dim, jutsuDef.particle, { x: origin.x + dir.x * 2.5, y: origin.y + 1.2, z: origin.z + dir.z * 2.5 });
            safePlaySound(player, jutsuDef.sound, { volume: 0.9, pitch: 0.8 });
            return true;
        }

        case "swamp_underworld": {
            const center = { x: origin.x + dir.x * 4, y: origin.y - 1, z: origin.z + dir.z * 4 };
            for (let dx = -2; dx <= 2; dx++) {
                for (let dz = -2; dz <= 2; dz++) {
                    placeTemporaryBlock(dim, { x: center.x + dx, y: center.y, z: center.z + dz }, "minecraft:mud", 120, currentTick, false);
                }
            }
            const near = dim.getEntities({ location: { x: center.x, y: center.y + 1, z: center.z }, maxDistance: 3.5, excludeFamilies: ["inanimate"] });
            for (const t of near) {
                if (isTargetAllowed(player, t)) {
                    dealJutsuDamage(player, t, jutsuDef, jutsuDef.damage, {
                        effects: [{ id: "slowness", ticks: 120, amp: 3 }]
                    });
                }
            }
            spawnParticleSafe(dim, jutsuDef.particle, { x: center.x, y: center.y + 1.2, z: center.z });
            safePlaySound(player, jutsuDef.sound, { volume: 0.9, pitch: 0.7 });
            return true;
        }

        case "hiding_in_earth": {
            player.addEffect("invisibility", 60, { amplifier: 0, showParticles: false });
            player.addEffect("resistance", 60, { amplifier: 2, showParticles: false });
            player.addEffect("water_breathing", 60, { amplifier: 0, showParticles: false });
            spawnParticleSafe(dim, jutsuDef.particle, { x: origin.x, y: origin.y + 0.5, z: origin.z });
            safePlaySound(player, jutsuDef.sound, { volume: 0.9, pitch: 0.8 });
            return true;
        }

        case "earth_dragon_bomb": {
            const { rx, rz } = getHorizontalBasis(dir);
            for (let i = 0; i < 4; i++) {
                const offset = (i - 1.5) * 0.35;
                const dvec = { x: dir.x + rx * offset * 0.3, y: dir.y, z: dir.z + rz * offset * 0.3 };
                for (let d = 1.5; d <= jutsuDef.range; d += 1.5) {
                    const pt = { x: head.x + dvec.x * d, y: head.y + dvec.y * d, z: head.z + dvec.z * d };
                    if (!low && Math.floor(d) % 2 === 0) spawnParticleSafe(dim, jutsuDef.particle, pt);
                    const hit = dim.getEntities({ location: pt, maxDistance: 1.6, excludeFamilies: ["inanimate"] })
                        .find((e) => isTargetAllowed(player, e));
                    if (hit) {
                        dealJutsuDamage(player, hit, jutsuDef, jutsuDef.damage, { dir: dvec, knockback: 0.8 });
                        break;
                    }
                }
            }
            safePlaySound(player, jutsuDef.sound, { volume: 0.85, pitch: 0.9 });
            return true;
        }

        case "rasengan": {
            const center = { x: origin.x + dir.x * 2.4, y: origin.y + 1.1, z: origin.z + dir.z * 2.4 };
            spawnParticleSafe(dim, jutsuDef.particle, center);
            const near = dim.getEntities({ location: center, maxDistance: 2.8, excludeFamilies: ["inanimate"] });
            for (const t of near) {
                if (isTargetAllowed(player, t)) {
                    dealJutsuDamage(player, t, jutsuDef, jutsuDef.damage, { dir, knockback: 1.9, lift: 0.45 });
                }
            }
            safePlaySound(player, jutsuDef.sound, { volume: 0.85, pitch: 1.25 });
            return true;
        }

        case "giant_rasengan": {
            const center = { x: origin.x + dir.x * 3.0, y: origin.y + 1.3, z: origin.z + dir.z * 3.0 };
            spawnParticleSafe(dim, jutsuDef.particle, center);
            const near = dim.getEntities({ location: center, maxDistance: jutsuDef.radius, excludeFamilies: ["inanimate"] });
            for (const t of near) {
                if (isTargetAllowed(player, t)) {
                    dealJutsuDamage(player, t, jutsuDef, jutsuDef.damage, { dir, knockback: 2.4, lift: 0.55 });
                }
            }
            safePlaySound(player, jutsuDef.sound, { volume: 1.0, pitch: 0.8 });
            return true;
        }

        case "shadow_clone": {
            const spawned = spawnNinjaClone(player, "shadow", currentTick);
            if (spawned === 0) {
                player.sendMessage("§e[Phân Thân] §fKhông thể triệu hồi phân thân tại đây.");
                return false;
            }
            safePlaySound(player, jutsuDef.sound, { volume: 0.8, pitch: 1.0 });
            player.sendMessage(`§b[Phân Thân Ảnh] §fĐã triệu hồi §e${spawned}§f phân thân (tồn tại 30s)!`);
            return true;
        }

        default:
            return false;
    }
}

export function castEquippedJutsu(player, currentTick = system.currentTick) {
    if (!player?.isValid) {
        return;
    }
    ensurePlayerActiveElement(player);
    const equippedId = String(player.getDynamicProperty(PLAYER_DP.EQUIPPED_JUTSU) ?? "naruto:shunshin");
    const jutsuDef = getJutsuById(equippedId);
    if (!jutsuDef) {
        player.sendMessage("§e[Nhẫn Thuật] §fChiêu đang trang bị không hợp lệ.");
        return;
    }

    const remain = getJutsuCooldownRemaining(player.id, jutsuDef.id, currentTick);
    if (remain > 0) {
        const sec = (remain / 20).toFixed(1);
        player.sendMessage(`§e[Nhẫn Thuật] §f${jutsuDef.name} đang hồi chiêu (${sec}s).`);
        return;
    }

    if (!consumeChakra(player, jutsuDef.cost, currentTick)) {
        player.sendMessage(`§c[Nhẫn Thuật] §fKhông đủ Chakra để thi triển §e${jutsuDef.name}§f (cần ${jutsuDef.cost}).`);
        return;
    }

    const ok = executeJutsu(player, jutsuDef, currentTick);
    if (ok) {
        setJutsuCooldown(player, jutsuDef, currentTick);
        player.sendMessage(`§b[Nhẫn Thuật] §fĐã thi triển §e${jutsuDef.name}§f!`);
    }
}

export function registerJutsuHooks() {
    if (jutsuHooksRegistered) {
        return;
    }
    jutsuHooksRegistered = true;

    // Tự động Thế Thân (oak_log) qua world.beforeEvents.entityHurt khi nhận đòn mạnh >= 6 dmg
    world.beforeEvents.entityHurt.subscribe((ev) => {
        const hurt = ev.hurtEntity;
        if (!hurt?.isValid || hurt.typeId !== "minecraft:player" || guardedJutsuHit.has(hurt.id)) {
            return;
        }
        if (ev.damage < 6) {
            return;
        }
        const settings = getPlayerSettings(hurt);
        if (!settings.autoSubstitute) {
            return;
        }
        const currentTick = system.currentTick;
        if (currentTick < (autoSubCooldownMap.get(hurt.id) ?? 0)) {
            return;
        }
        const unlocked = getUnlockedJutsus(hurt);
        if (!unlocked.has("naruto:substitution")) {
            return;
        }
        const chakra = Number(hurt.getDynamicProperty(PLAYER_DP.CHAKRA) ?? 0);
        if (chakra < 25) {
            return;
        }

        ev.cancel = true;
        autoSubCooldownMap.set(hurt.id, currentTick + 360); // 18s CD
        const attacker = ev.damageSource?.damagingEntity;
        const origin = { x: hurt.location.x, y: hurt.location.y, z: hurt.location.z };
        const dim = hurt.dimension;

        system.run(() => {
            if (!hurt?.isValid) return;
            consumeChakra(hurt, 25, system.currentTick);
            placeTemporaryBlock(dim, origin, "minecraft:oak_log", 100, system.currentTick, true);
            spawnParticleSafe(dim, "naruto:substitution_puff", { x: origin.x, y: origin.y + 1, z: origin.z }, "minecraft:large_explosion");
            let dest = null;
            if (attacker?.isValid) {
                const adir = attacker.getViewDirection();
                dest = findSafeTeleportSpot(dim, {
                    x: attacker.location.x - adir.x * 2.5,
                    y: attacker.location.y,
                    z: attacker.location.z - adir.z * 2.5
                });
            }
            if (!dest) {
                const d = hurt.getViewDirection();
                dest = findSafeTeleportSpot(dim, {
                    x: origin.x - d.x * 4,
                    y: origin.y,
                    z: origin.z - d.z * 4
                });
            }
            if (dest) {
                hurt.teleport(dest, { dimension: dim, keepVelocity: false });
            }
            hurt.addEffect("speed", 40, { amplifier: 1, showParticles: false });
            safePlaySound(hurt, "random.pop", { volume: 0.9, pitch: 0.7 });
            hurt.sendMessage("§b[Thế Thân] §fĐã tự động đổi thân bằng khúc gỗ để né đòn mạnh!");
        });
    });

    // Đòn đánh cận chiến kích hoạt Chidori đang tụ
    world.afterEvents.entityHitEntity.subscribe((ev) => {
        const attacker = ev.damagingEntity;
        const target = ev.hitEntity;
        if (!attacker?.isValid || attacker.typeId !== "minecraft:player" || !target?.isValid) {
            return;
        }
        const expire = chidoriChargeMap.get(attacker.id) ?? 0;
        if (system.currentTick <= expire) {
            chidoriChargeMap.delete(attacker.id);
            const def = JUTSU_REGISTRY["naruto:chidori"];
            dealJutsuDamage(attacker, target, def, def.damage, {
                dir: attacker.getViewDirection(),
                knockback: 1.0,
                effects: [{ id: "slowness", ticks: 30, amp: 2 }]
            });
            spawnParticleSafe(attacker.dimension, def.particle, { x: target.location.x, y: target.location.y + 1, z: target.location.z });
            safePlaySound(attacker, "ambient.weather.lightning.impact", { volume: 0.9, pitch: 1.3 });
            attacker.sendMessage("§b[Chidori] §fĐã giáng đòn Lôi Thiết xuyên giáp!");
        }
    });

    // Phân thân Lôi Độn nổ sét khi bị hạ
    world.afterEvents.entityDie.subscribe((ev) => {
        const deadId = ev.deadEntity?.id;
        if (!deadId) return;
        const idx = activeClones.findIndex((c) => c.entityId === deadId);
        if (idx >= 0) {
            const [entry] = activeClones.splice(idx, 1);
            if (entry.kind === "lightning") {
                detonateLightningClone(entry);
            }
        }
    });
}

export function processJutsuTick(currentTick) {const _playerById = delayedSpells.length > 0 ? new Map(world.getAllPlayers().map((p) => [p.id, p])) : null;const _dimCache = new Map();const _getDim = (id) => { let d = _dimCache.get(id); if (!d) { d = world.getDimension(id); _dimCache.set(id, d); } return d; };
    processTempBlocksTick(currentTick);

    // Xử lý Hôi Tích Thiêu nổ trễ
    for (let i = delayedSpells.length - 1; i >= 0; i--) {
        const sp = delayedSpells[i];
        if (currentTick < sp.detonateTick) {
            continue;
        }
        delayedSpells.splice(i, 1);
        try {
            const dim = _getDim(sp.dimId);
            const owner = _playerById ? _playerById.get(sp.ownerId) : undefined;
            const pos = { x: sp.x, y: sp.y, z: sp.z };
            spawnParticleSafe(dim, "naruto:fire_orb", pos, "minecraft:large_explosion");
            dim.playSound("random.explode", pos);
            const near = dim.getEntities({ location: pos, maxDistance: sp.jutsuDef.radius, excludeFamilies: ["inanimate"] });
            for (const t of near) {
                if (owner && isTargetAllowed(owner, t)) {
                    dealJutsuDamage(owner, t, sp.jutsuDef, sp.jutsuDef.damage, { fireSeconds: 5, knockback: 0.8 });
                }
            }
        } catch {
            // Bỏ qua chunk chưa nạp
        }
    }

    // Dọn dẹp phân thân hết hạn và lưu vị trí cuối cho Lôi Phân Thân
    for (let i = activeClones.length - 1; i >= 0; i--) {
        const entry = activeClones[i];
        let ent;
        try {
            ent = world.getEntity(entry.entityId);
        } catch {
            ent = undefined;
        }
        if (!ent?.isValid) {
            activeClones.splice(i, 1);
            if (entry.kind === "lightning") {
                detonateLightningClone(entry);
            }
            continue;
        }
        entry.lastPos = { x: ent.location.x, y: ent.location.y, z: ent.location.z };
        entry.dimId = ent.dimension.id;
        if (currentTick >= entry.expireTick) {
            activeClones.splice(i, 1);
            try {
                ent.remove();
            } catch {
                // Bỏ qua
            }
            if (entry.kind === "lightning") {
                detonateLightningClone(entry);
            } else {
                try {
                    spawnParticleSafe(_getDim(entry.dimId), "naruto:substitution_puff", entry.lastPos);
                } catch {
                    // Bỏ qua
                }
            }
        }
    }
}
