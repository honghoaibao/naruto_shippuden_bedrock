import { handleWeaponComboHit, registerComboCleanup } from "../combat/weapon_combo.js";
import { EquipmentSlot, ItemStack, system, world } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import {
    ELEMENT_DISPLAY_NAMES,
    PLAYER_DP,
    WORLD_DP
} from "../config/constants.js";
import { consumeChakra, markCombatActivity, restoreChakra } from "../chakra.js";
import { addRyo } from "../currency.js";
import { findSafeTeleportSpot, isLowMobileMode, parseJsonSafe } from "../utils/helpers.js";
import { getPlayerClanId } from "../clans/clan_passives.js";

const BASIC_ELEMENTS = ["fire", "water", "wind", "lightning", "earth"];

export const AKATSUKI_RING_META = {
    "naruto:ring_rei": { key: "rei", name: "Nhẫn Linh (Rei)", bonus: "+10% sát thương Nhẫn Thuật" },
    "naruto:ring_sei": { key: "sei", name: "Nhẫn Thanh (Sei)", bonus: "Tăng tầm đánh & kháng làm chậm" },
    "naruto:ring_byaku": { key: "byaku", name: "Nhẫn Bạch (Byaku)", bonus: "-25% sát thương rơi" },
    "naruto:ring_shu": { key: "shu", name: "Nhẫn Chu (Shu)", bonus: "Kháng Ảo Thuật & giảm lửa" },
    "naruto:ring_gen": { key: "gen", name: "Nhẫn Huyền (Gen)", bonus: "Hồi máu nhẹ ban ngày trên cỏ" },
    "naruto:ring_san": { key: "san", name: "Nhẫn Tam (San)", bonus: "Giảm nhẹ thời gian hồi chiêu" },
    "naruto:ring_hoku": { key: "hoku", name: "Nhẫn Bắc (Hoku)", bonus: "+15% Ryo nhận được" },
    "naruto:ring_nan": { key: "nan", name: "Nhẫn Nam (Nan)", bonus: "Tăng tốc độ khi ở dưới nước" },
    "naruto:ring_gyoku": { key: "gyoku", name: "Nhẫn Ngọc (Gyoku)", bonus: "+15% sát thương cận chiến" },
    "naruto:ring_ku": { key: "ku", name: "Nhẫn Không (Ku)", bonus: "-8% tiêu hao Chakra" }
};

const AKATSUKI_RING_IDS = Object.keys(AKATSUKI_RING_META);

const poisonCoatUntilMap = new Map();       // playerId -> tick
const kamuiCooldownMap = new Map();         // playerId -> tick
const kamuiInvulnUntilMap = new Map();      // playerId -> tick
const weaponCooldownMap = new Map();        // `${playerId}:${key}` -> tick
const akimichiPillCountMap = new Map();     // playerId -> { count, resetTick }
const pendingShibukiTargets = new Map();    // entityId -> true
const leaderNotifiedSet = new Set();        // playerId
const ringCacheMap = new Map();             // playerId -> Set<string>
const armorCacheMap = new Map();            // playerId -> { head, chest, legs, feet }
let equipmentHooksRegistered = false;

function getEquipmentIds(player) {
    try {
        const eq = player.getComponent("minecraft:equippable");
        if (!eq) {
            return { head: "", chest: "", legs: "", feet: "" };
        }
        return {
            head: String(eq.getEquipment(EquipmentSlot.Head)?.typeId ?? ""),
            chest: String(eq.getEquipment(EquipmentSlot.Chest)?.typeId ?? ""),
            legs: String(eq.getEquipment(EquipmentSlot.Legs)?.typeId ?? ""),
            feet: String(eq.getEquipment(EquipmentSlot.Feet)?.typeId ?? "")
        };
    } catch {
        return { head: "", chest: "", legs: "", feet: "" };
    }
}

function getCachedArmor(player) {
    const cached = armorCacheMap.get(player.id);
    if (cached) {
        return cached;
    }
    const fresh = getEquipmentIds(player);
    armorCacheMap.set(player.id, fresh);
    return fresh;
}

export function getPlayerRings(player) {
    const cached = ringCacheMap.get(player.id);
    if (cached) {
        return cached;
    }
    const arr = parseJsonSafe(player.getDynamicProperty(PLAYER_DP.AKATSUKI_RINGS), []);
    const set = new Set(Array.isArray(arr) ? arr.filter((x) => typeof x === "string") : []);
    ringCacheMap.set(player.id, set);
    return set;
}

export function hasAkatsukiLeaderBonus(player) {
    return getPlayerRings(player).size >= 10;
}

export function getAkatsukiRingCount(player) {
    return getPlayerRings(player).size;
}

function syncPlayerRingsFromInventory(player, announce = true) {
    if (!player?.isValid) {
        return;
    }
    const inv = player.getComponent("inventory")?.container;
    if (!inv) {
        return;
    }
    const prev = getPlayerRings(player);
    let changed = false;
    for (let i = 0; i < inv.size; i++) {
        const item = inv.getItem(i);
        if (!item) {
            continue;
        }
        if (AKATSUKI_RING_META[item.typeId] && !prev.has(item.typeId)) {
            prev.add(item.typeId);
            changed = true;
            if (announce) {
                const info = AKATSUKI_RING_META[item.typeId];
                player.sendMessage(`§d[Nhẫn Akatsuki] §fĐã thu thập §e${info.name}§f (${prev.size}/10) — ${info.bonus}.`);
            }
        }
    }
    if (changed) {
        player.setDynamicProperty(PLAYER_DP.AKATSUKI_RINGS, JSON.stringify([...prev]));
        ringCacheMap.set(player.id, prev);
    }
    if (prev.size >= 10 && !leaderNotifiedSet.has(player.id)) {
        leaderNotifiedSet.add(player.id);
        player.sendMessage("§4[Akatsuki] §fBạn đã thu thập đủ §e10/10 Nhẫn Akatsuki§f! Mở khóa danh hiệu §cThủ Lĩnh Akatsuki §f(+20% sát thương Nhẫn Thuật).");
    }
}

export function hasAnbuMask(player) {
    const armor = getCachedArmor(player);
    return armor.head === "naruto:anbu_mask";
}

function isFullAnbuSet(armor) {
    return armor.head === "naruto:anbu_mask"
        && armor.chest === "naruto:anbu_chest"
        && armor.legs === "naruto:anbu_legs"
        && armor.feet === "naruto:anbu_boots";
}

function isFullJoninSet(armor) {
    return armor.head === "naruto:jonin_headband"
        && armor.chest === "naruto:jonin_vest"
        && armor.legs === "naruto:jonin_legs"
        && armor.feet === "naruto:jonin_boots";
}

function isFullAkatsukiSet(armor) {
    return armor.head === "naruto:akatsuki_hat"
        && armor.chest === "naruto:akatsuki_cloak";
}

function isFullKageSet(armor) {
    return armor.head === "naruto:kage_hat"
        && armor.chest === "naruto:kage_cloak";
}

export function getEquipmentChakraCostMultiplier(player) {
    return getPlayerRings(player).has("naruto:ring_ku") ? 0.92 : 1.0;
}

export function getEquipmentMaxChakraMultiplier(player) {
    return isFullKageSet(getCachedArmor(player)) ? 1.10 : 1.0;
}

export function getEquipmentRyoMultiplier(player) {
    let mult = 1.0;
    if (getPlayerRings(player).has("naruto:ring_hoku")) {
        mult *= 1.15;
    }
    if (isFullKageSet(getCachedArmor(player))) {
        mult *= 1.15;
    }
    return mult;
}

export function getEquipmentJutsuDmgMultiplier(player) {
    let mult = 1.0;
    if (getPlayerRings(player).has("naruto:ring_rei")) {
        mult *= 1.10;
    }
    if (isFullAkatsukiSet(getCachedArmor(player))) {
        mult *= 1.10;
    }
    if (hasAkatsukiLeaderBonus(player)) {
        mult *= 1.20;
    }
    return mult;
}

export function getEquipmentCooldownMultiplier(player) {
    return getPlayerRings(player).has("naruto:ring_san") ? 0.95 : 1.0;
}

function checkCooldown(player, key, cdTicks) {
    const mapKey = `${player.id}:${key}`;
    const now = system.currentTick;
    const ready = weaponCooldownMap.get(mapKey) ?? 0;
    if (now < ready) {
        return { ok: false, left: ((ready - now) / 20).toFixed(1) };
    }
    weaponCooldownMap.set(mapKey, now + cdTicks);
    return { ok: true, left: "0.0" };
}

function consumeOneHeldItem(player, expectedId) {
    const inv = player.getComponent("inventory")?.container;
    if (!inv) {
        return false;
    }
    const slot = player.selectedSlotIndex;
    const item = inv.getItem(slot);
    if (!item || (expectedId && item.typeId !== expectedId)) {
        return false;
    }
    if (item.amount > 1) {
        item.amount -= 1;
        inv.setItem(slot, item);
    } else {
        inv.setItem(slot, undefined);
    }
    return true;
}

function findFirstTargetInRay(player, maxDistance) {
    try {
        const hits = player.getEntitiesFromViewDirection({
            maxDistance,
            excludeTypes: ["minecraft:item", "minecraft:xp_orb", "minecraft:arrow"]
        });
        for (const hit of hits) {
            if (hit.entity?.isValid && hit.entity.id !== player.id) {
                return hit.entity;
            }
        }
    } catch {
        // Fallback nếu không raycast được
    }
    return null;
}

function isRainingInDimension(player) {
    try {
        const w = String(player.dimension.getWeather?.() ?? "Clear").toLowerCase();
        return w === "rain" || w === "thunder";
    } catch {
        return false;
    }
}

function safeSpawnParticle(dim, particleId, loc) {
    if (isLowMobileMode()) {
        return;
    }
    try {
        dim.spawnParticle(particleId, loc);
    } catch {
        // Bỏ qua lỗi hạt
    }
}

function safePlaySound(player, soundId, opts = { volume: 0.7, pitch: 1.0 }) {
    try {
        player.playSound(soundId, opts);
    } catch {
        // Bỏ qua lỗi âm thanh
    }
}

async function openSusanooEssenceMenu(player) {
    const clan = getPlayerClanId(player);
    if (clan !== "uchiha") {
        player.sendMessage("§c[Tinh Chất Susanoo] §fChỉ thành viên gia tộc §eUchiha §fmới có thể hấp thụ vật phẩm này.");
        return;
    }
    const form = new ActionFormData()
        .title("Tinh Chất Susanoo")
        .body("Chọn màu sắc biến thể Susanoo muốn khắc ấn (tối ưu hóa khi mở khóa Giai đoạn 7):")
        .button("Xanh Lam (Madara)")
        .button("Tím Đậm (Sasuke)")
        .button("Đỏ Cam (Itachi)")
        .button("Xanh Lục (Shisui)");
    const res = await form.show(player);
    if (res.canceled) {
        return;
    }
    const variants = ["blue", "purple", "orange", "green"];
    const names = ["Xanh Lam", "Tím Đậm", "Đỏ Cam", "Xanh Lục"];
    const idx = res.selection ?? 0;
    const raw = parseJsonSafe(player.getDynamicProperty(PLAYER_DP.SETTINGS), {});
    const next = typeof raw === "object" && raw !== null ? raw : {};
    next.susanooVariant = variants[idx];
    player.setDynamicProperty(PLAYER_DP.SETTINGS, JSON.stringify(next));
    consumeOneHeldItem(player, "naruto:susanoo_essence");
    safePlaySound(player, "random.levelup", { volume: 0.8, pitch: 0.9 });
    player.sendMessage(`§5[Susanoo] §fĐã chọn màu ấn ký: §e${names[idx]}§f.`);
}

async function openEdoRosterMenu(player) {
    const edoEnabled = Boolean(world.getDynamicProperty(WORLD_DP.EDO_ENABLED));
    const roster = parseJsonSafe(player.getDynamicProperty(PLAYER_DP.EDO_ROSTER), []);
    const list = Array.isArray(roster) ? roster : [];
    const status = edoEnabled ? "§aĐang bật" : "§cĐang tắt trong Cài đặt Admin";
    const body = list.length === 0
        ? `Trạng thái Uế Thổ: ${status}\n\nChưa có linh hồn Boss nào trong danh sách. Hãy dùng Ống Lấy Mẫu DNA để thu thập trước khi triệu hồi (mở đầy đủ ở Giai đoạn 7).`
        : `Trạng thái Uế Thổ: ${status}\n\nDanh sách mẫu DNA đã lưu (${list.length}):\n${list.map((n, i) => `${i + 1}. ${n}`).join("\n")}`;
    const form = new ActionFormData()
        .title("Cuộn Uế Thổ Chuyển Sinh")
        .body(body)
        .button("Đóng");
    await form.show(player);
}

async function openHiraishinMenu(player) {
    const marksRaw = parseJsonSafe(player.getDynamicProperty(PLAYER_DP.HIRAISHIN_MARKS), []);
    const marks = Array.isArray(marksRaw) ? marksRaw : [];
    const form = new ActionFormData()
        .title("Phi Lôi Thần Thuật (Hiraishin)")
        .body(`Đã khắc ${marks.length}/3 điểm dịch chuyển. Chọn hành động:`)
        .button("Khắc Ấn tại vị trí hiện tại");
    marks.forEach((m, i) => {
        form.button(`Dịch chuyển #${i + 1} (${Math.round(m.x)}, ${Math.round(m.y)}, ${Math.round(m.z)})`);
    });
    if (marks.length > 0) {
        form.button("Xóa toàn bộ điểm đánh dấu");
    }
    const res = await form.show(player);
    if (res.canceled) {
        return;
    }
    if (res.selection === 0) {
        const loc = player.location;
        const dimId = player.dimension.id;
        const next = [...marks.slice(-2), { x: loc.x, y: loc.y, z: loc.z, dim: dimId }];
        player.setDynamicProperty(PLAYER_DP.HIRAISHIN_MARKS, JSON.stringify(next));
        safePlaySound(player, "random.orb", { volume: 0.8, pitch: 1.5 });
        player.sendMessage(`§e[Phi Lôi Thần] §fĐã khắc ấn #${next.length} tại (${Math.round(loc.x)}, ${Math.round(loc.y)}, ${Math.round(loc.z)}).`);
        return;
    }
    if (marks.length > 0 && res.selection === marks.length + 1) {
        player.setDynamicProperty(PLAYER_DP.HIRAISHIN_MARKS, "[]");
        player.sendMessage("§e[Phi Lôi Thần] §fĐã xóa toàn bộ dấu ấn.");
        return;
    }
    const target = marks[res.selection - 1];
    if (!target) {
        return;
    }
    if (!consumeChakra(player, 24, system.currentTick)) {
        player.sendMessage("§c[Phi Lôi Thần] §fKhông đủ Chakra (cần 24).");
        return;
    }
    try {
        const dim = world.getDimension(target.dim || "minecraft:overworld");
        const safe = findSafeTeleportSpot(dim, target) ?? { x: target.x, y: target.y, z: target.z };
        safeSpawnParticle(player.dimension, "minecraft:basic_portal_particle", {
            x: player.location.x,
            y: player.location.y + 1,
            z: player.location.z
        });
        player.teleport(safe, { dimension: dim, keepVelocity: false });
        safePlaySound(player, "mob.endermen.portal", { volume: 0.8, pitch: 1.2 });
        player.sendMessage("§e[Phi Lôi Thần] §fDịch chuyển tức thời thành công!");
    } catch {
        player.sendMessage("§c[Phi Lôi Thần] §fKhông thể dịch chuyển tới chiều không gian đích.");
    }
}

function handleRangedProjectile(player, key, itemId, cdTicks, range, damage, knockback = 0.6, sound = "random.bow") {
    const cd = checkCooldown(player, key, cdTicks);
    if (!cd.ok) {
        return;
    }
    if (!consumeOneHeldItem(player, itemId)) {
        return;
    }
    const dir = player.getViewDirection();
    const target = findFirstTargetInRay(player, range);
    safePlaySound(player, sound, { volume: 0.7, pitch: 1.3 });
    if (target) {
        try {
            target.applyDamage(damage, { cause: "projectile", damagingEntity: player });
            target.applyKnockback({ x: dir.x * knockback, z: dir.z * knockback }, 0.25);
            safeSpawnParticle(player.dimension, "minecraft:crit", {
                x: target.location.x,
                y: target.location.y + 1,
                z: target.location.z
            });
            markCombatActivity(player.id, system.currentTick);
        } catch {
            // Bỏ qua lỗi sát thương
        }
    } else {
        safeSpawnParticle(player.dimension, "minecraft:basic_smoke_particle", {
            x: player.location.x + dir.x * 2,
            y: player.location.y + 1.4 + dir.y * 2,
            z: player.location.z + dir.z * 2
        });
    }
}

function triggerNonGriefExplosion(dim, pos, power, attacker, extraDamage = 10) {
    const allowBreak = Boolean(world.getDynamicProperty(WORLD_DP.ALLOW_BLOCK_DESTRUCTION));
    if (allowBreak) {
        try {
            dim.createExplosion(pos, power, { breaksBlocks: true, causesFire: false, source: attacker });
            return;
        } catch {
            // Fallback an toàn
        }
    }
    safeSpawnParticle(dim, "minecraft:huge_explosion_emitter", pos);
    try {
        const nearby = dim.getEntities({ location: pos, maxDistance: power + 2.5 });
        const ff = Boolean(world.getDynamicProperty(WORLD_DP.FRIENDLY_FIRE));
        for (const ent of nearby) {
            if (!ent?.isValid) {
                continue;
            }
            if (attacker && ent.id === attacker.id) {
                continue;
            }
            if (attacker && ent.typeId === "minecraft:player" && !ff) {
                continue;
            }
            try {
                ent.applyDamage(extraDamage, { cause: "entityExplosion", damagingEntity: attacker });
                const dx = ent.location.x - pos.x;
                const dz = ent.location.z - pos.z;
                const len = Math.max(0.1, Math.hypot(dx, dz));
                ent.applyKnockback({ x: (dx / len) * 1.1, z: (dz / len) * 1.1 }, 0.35);
            } catch {
                // Bỏ qua entity không nhận sát thương
            }
        }
    } catch {
        // Bỏ qua lỗi tìm entity
    }
}

export function registerEquipmentComponents(itemComponentRegistry) {
    itemComponentRegistry.registerCustomComponent("naruto:chakra_paper_use", {
        onUse(ev) {
            const p = ev.source;
            if (p?.typeId !== "minecraft:player") return;
            system.run(() => {
                const raw = parseJsonSafe(p.getDynamicProperty(PLAYER_DP.ELEMENTS), []);
                let elems = Array.isArray(raw) ? raw.filter((e) => typeof e === "string" && e !== "none") : [];
                if (elems.length === 0) {
                    const chosen = BASIC_ELEMENTS[Math.floor(Math.random() * BASIC_ELEMENTS.length)];
                    elems = [chosen];
                    p.setDynamicProperty(PLAYER_DP.ELEMENTS, JSON.stringify(elems));
                }
                consumeOneHeldItem(p, "naruto:chakra_paper");
                const names = elems.map((e) => ELEMENT_DISPLAY_NAMES[e] ?? e).join(", ");
                safePlaySound(p, "random.orb", { volume: 0.7, pitch: 1.2 });
                p.sendMessage(`§b[Giấy Quỳ Chakra] §fHệ Chakra tự nhiên của bạn: §e${names}§f!`);
            });
        }
    });

    itemComponentRegistry.registerCustomComponent("naruto:susanoo_essence_use", {
        onUse(ev) {
            const p = ev.source;
            if (p?.typeId !== "minecraft:player") return;
            system.run(() => openSusanooEssenceMenu(p));
        }
    });

    itemComponentRegistry.registerCustomComponent("naruto:edo_scroll_use", {
        onUse(ev) {
            const p = ev.source;
            if (p?.typeId !== "minecraft:player") return;
            system.run(() => openEdoRosterMenu(p));
        }
    });

    itemComponentRegistry.registerCustomComponent("naruto:dna_extractor_use", {
        onUse(ev) {
            const p = ev.source;
            if (p?.typeId !== "minecraft:player") return;
            system.run(() => {
                const target = findFirstTargetInRay(p, 5);
                if (!target) {
                    p.sendMessage("§e[Ống Lấy Mẫu DNA] §fHãy nhắm gần vào một mục tiêu (Boss/Quái) trong tầm 5 ô.");
                    return;
                }
                const targetName = target.nameTag || target.typeId.replace(/^minecraft:/, "").replace(/^naruto:/, "").replace(/_/g, " ");
                const roster = parseJsonSafe(p.getDynamicProperty(PLAYER_DP.EDO_ROSTER), []);
                const list = Array.isArray(roster) ? roster : [];
                if (!list.includes(targetName)) {
                    list.push(targetName);
                    p.setDynamicProperty(PLAYER_DP.EDO_ROSTER, JSON.stringify(list.slice(-12)));
                }
                const inv = p.getComponent("inventory")?.container;
                if (inv) {
                    inv.addItem(new ItemStack("naruto:dna_sample", 1));
                }
                safePlaySound(p, "random.drink", { volume: 0.7, pitch: 1.4 });
                p.sendMessage(`§a[Ống Lấy Mẫu DNA] §fĐã thu thập mẫu DNA của §e${targetName}§f!`);
            });
        }
    });

    itemComponentRegistry.registerCustomComponent("naruto:bijuu_seal_use", {
        onUse(ev) {
            const p = ev.source;
            if (p?.typeId !== "minecraft:player") return;
            system.run(() => {
                const bijuu = Number(p.getDynamicProperty(PLAYER_DP.TAILED_BEAST) ?? 0);
                if (bijuu > 0) {
                    p.sendMessage(`§6[Cuộn Phong Ấn Vĩ Thú] §fBạn đang phong ấn Vĩ Thú #${bijuu}.`);
                } else {
                    p.sendMessage("§6[Cuộn Phong Ấn Vĩ Thú] §fChưa phát hiện Vĩ Thú gần bạn (sẽ mở toàn bộ Boss Vĩ Thú ở Giai đoạn 8).");
                }
            });
        }
    });

    itemComponentRegistry.registerCustomComponent("naruto:bijuu_release_use", {
        onUse(ev) {
            const p = ev.source;
            if (p?.typeId !== "minecraft:player") return;
            system.run(() => {
                const bijuu = Number(p.getDynamicProperty(PLAYER_DP.TAILED_BEAST) ?? 0);
                if (bijuu <= 0) {
                    p.sendMessage("§b[Cuộn Giải Ấn] §fHiện tại bạn không có phong ấn Vĩ Thú nào.");
                    return;
                }
                consumeOneHeldItem(p, "naruto:bijuu_release_scroll");
                p.setDynamicProperty(PLAYER_DP.TAILED_BEAST, 0);
                p.setDynamicProperty(PLAYER_DP.BIJUU_STAGE, 0);
                p.sendMessage("§b[Cuộn Giải Ấn] §fĐã giải ấn Vĩ Thú thành công.");
            });
        }
    });

    itemComponentRegistry.registerCustomComponent("naruto:compass_use", {
        onUse(ev) {
            const p = ev.source;
            if (p?.typeId !== "minecraft:player") return;
            system.run(() => {
                const akatsuki = p.dimension.getEntities({ families: ["akatsuki"] });
                if (akatsuki.length === 0) {
                    p.sendMessage("§c[La Bàn Akatsuki] §fChưa phát hiện thành viên Akatsuki trong khu vực (Boss Akatsuki ra mắt Giai đoạn 9).");
                    return;
                }
                const nearest = akatsuki[0];
                const d = Math.round(Math.hypot(nearest.location.x - p.location.x, nearest.location.z - p.location.z));
                p.sendMessage(`§c[La Bàn Akatsuki] §fPhát hiện mục tiêu cách §e${d} ô §f(${Math.round(nearest.location.x)}, ${Math.round(nearest.location.z)}).`);
            });
        }
    });

    itemComponentRegistry.registerCustomComponent("naruto:weather_charm_use", {
        onUse(ev) {
            const p = ev.source;
            if (p?.typeId !== "minecraft:player") return;
            system.run(() => {
                const active = String(world.getDynamicProperty(WORLD_DP.ACTIVE_DISASTER) ?? "none");
                if (active === "none") {
                    p.sendMessage("§b[Bùa Thời Tiết] §fBầu trời hiện đang yên bình, không có thiên tai.");
                    return;
                }
                consumeOneHeldItem(p, "naruto:weather_charm");
                world.setDynamicProperty(WORLD_DP.ACTIVE_DISASTER, "none");
                world.setDynamicProperty(WORLD_DP.DISASTER_END_TICK, 0);
                safePlaySound(p, "random.levelup", { volume: 0.7, pitch: 1.4 });
                p.sendMessage("§b[Bùa Thời Tiết] §fĐã hóa giải thiên tai thành công!");
            });
        }
    });

    itemComponentRegistry.registerCustomComponent("naruto:akatsuki_summon_use", {
        onUse(ev) {
            const p = ev.source;
            if (p?.typeId !== "minecraft:player") return;
            system.run(() => {
                p.sendMessage("§4[Cuộn Triệu Hồi Akatsuki] §fĐấu trường Boss Akatsuki sẽ được kích hoạt đầy đủ ở Giai đoạn 9. Giữ cuộn này cho trận chiến sắp tới!");
            });
        }
    });

    itemComponentRegistry.registerCustomComponent("naruto:ryo_coin_use", {
        onUse(ev) {
            const p = ev.source;
            const id = ev.itemStack?.typeId;
            if (p?.typeId !== "minecraft:player" || !id) return;
            system.run(() => {
                const base = id === "naruto:ryo_coin_100" ? 100 : id === "naruto:ryo_coin_10" ? 10 : 1;
                const amount = Math.round(base * getEquipmentRyoMultiplier(p));
                if (!consumeOneHeldItem(p, id)) return;
                const total = addRyo(p, amount);
                safePlaySound(p, "random.orb", { volume: 0.6, pitch: 1.6 });
                p.sendMessage(`§6[Ryo] §fĐã nạp §e+${amount} Ryo §7(Tổng: ${total}).`);
            });
        }
    });

    itemComponentRegistry.registerCustomComponent("naruto:chakra_pill_use", {
        onUse(ev) {
            const p = ev.source;
            if (p?.typeId !== "minecraft:player") return;
            system.run(() => {
                const cd = checkCooldown(p, "chakra_pill", 100);
                if (!cd.ok) {
                    p.sendMessage(`§e[Đan Dược] §fĐang hồi chiêu (${cd.left}s).`);
                    return;
                }
                if (!consumeOneHeldItem(p, "naruto:chakra_pill")) return;
                const gained = restoreChakra(p, 120);
                safePlaySound(p, "random.burp", { volume: 0.7, pitch: 1.2 });
                p.sendMessage(`§b[Viên Chakra] §fHồi §a+${Math.round(gained)} Chakra§f!`);
            });
        }
    });

    itemComponentRegistry.registerCustomComponent("naruto:blood_pill_use", {
        onUse(ev) {
            const p = ev.source;
            if (p?.typeId !== "minecraft:player") return;
            system.run(() => {
                const cd = checkCooldown(p, "blood_pill", 120);
                if (!cd.ok) {
                    p.sendMessage(`§e[Đan Dược] §fĐang hồi chiêu (${cd.left}s).`);
                    return;
                }
                if (!consumeOneHeldItem(p, "naruto:blood_pill")) return;
                const hp = p.getComponent("minecraft:health");
                if (hp) {
                    hp.setCurrentValue(Math.min(hp.effectiveMax, hp.currentValue + 10));
                }
                p.addEffect("regeneration", 80, { amplifier: 1, showParticles: false });
                safePlaySound(p, "random.drink", { volume: 0.7, pitch: 1.0 });
                p.sendMessage("§c[Huyết Đan] §fĐã hồi phục sinh lực nhanh chóng!");
            });
        }
    });

    itemComponentRegistry.registerCustomComponent("naruto:akimichi_pill_use", {
        onUse(ev) {
            const p = ev.source;
            if (p?.typeId !== "minecraft:player") return;
            system.run(() => {
                const cd = checkCooldown(p, "akimichi_pill", 160);
                if (!cd.ok) {
                    p.sendMessage(`§e[Tam Sắc Hoàn] §fĐang hồi chiêu (${cd.left}s).`);
                    return;
                }
                if (!consumeOneHeldItem(p, "naruto:akimichi_pills")) return;
                const now = system.currentTick;
                const state = akimichiPillCountMap.get(p.id) ?? { count: 0, resetTick: now + 1200 };
                if (now > state.resetTick) {
                    state.count = 0;
                    state.resetTick = now + 1200;
                }
                state.count += 1;
                akimichiPillCountMap.set(p.id, state);
                if (state.count === 1) {
                    p.addEffect("strength", 300, { amplifier: 0, showParticles: false });
                    p.sendMessage("§a[Tam Sắc Hoàn - Viên Xanh] §fTăng sức mạnh Thể Thuật (15s).");
                } else if (state.count === 2) {
                    p.addEffect("strength", 300, { amplifier: 1, showParticles: false });
                    p.addEffect("resistance", 240, { amplifier: 0, showParticles: false });
                    p.sendMessage("§e[Tam Sắc Hoàn - Viên Vàng] §fBộc phát sức mạnh Cấp 2!");
                } else {
                    p.addEffect("strength", 240, { amplifier: 2, showParticles: false });
                    p.addEffect("speed", 240, { amplifier: 1, showParticles: false });
                    p.addEffect("nausea", 160, { amplifier: 0, showParticles: false });
                    p.addEffect("hunger", 240, { amplifier: 1, showParticles: false });
                    state.count = 0;
                    p.sendMessage("§c[Tam Sắc Hoàn - Viên Đỏ] §fCực hạn sức mạnh! Phản phệ gây buồn nôn và đói.");
                }
                safePlaySound(p, "random.fizz", { volume: 0.7, pitch: 1.2 });
            });
        }
    });

    itemComponentRegistry.registerCustomComponent("naruto:hiraishin_kunai_use", {
        onUse(ev) {
            const p = ev.source;
            if (p?.typeId !== "minecraft:player") return;
            system.run(() => openHiraishinMenu(p));
        }
    });

    itemComponentRegistry.registerCustomComponent("naruto:shuriken_use", {
        onUse(ev) {
            const p = ev.source;
            if (p?.typeId !== "minecraft:player") return;
            system.run(() => handleRangedProjectile(p, "shuriken", "naruto:shuriken", 8, 18, 5, 0.35));
        }
    });

    itemComponentRegistry.registerCustomComponent("naruto:fuma_shuriken_use", {
        onUse(ev) {
            const p = ev.source;
            if (p?.typeId !== "minecraft:player") return;
            system.run(() => handleRangedProjectile(p, "fuma", "naruto:fuma_shuriken", 18, 22, 10, 0.9, "mob.wither.shoot"));
        }
    });

    itemComponentRegistry.registerCustomComponent("naruto:senbon_use", {
        onUse(ev) {
            const p = ev.source;
            if (p?.typeId !== "minecraft:player") return;
            system.run(() => handleRangedProjectile(p, "senbon", "naruto:senbon", 6, 16, 4, 0.2));
        }
    });

    itemComponentRegistry.registerCustomComponent("naruto:paper_bomb_use", {
        onUse(ev) {
            const p = ev.source;
            if (p?.typeId !== "minecraft:player") return;
            system.run(() => {
                const cd = checkCooldown(p, "paper_bomb", 25);
                if (!cd.ok) return;
                if (!consumeOneHeldItem(p, "naruto:paper_bomb")) return;
                const dir = p.getViewDirection();
                const pos = {
                    x: p.location.x + dir.x * 4,
                    y: p.location.y + 1.0 + dir.y * 2,
                    z: p.location.z + dir.z * 4
                };
                const dim = p.dimension;
                safePlaySound(p, "random.fuse", { volume: 0.7, pitch: 1.2 });
                system.runTimeout(() => {
                    triggerNonGriefExplosion(dim, pos, 2.5, p, 12);
                    try {
                        dim.playSound?.("random.explode", pos);
                    } catch {
                        // ignore
                    }
                }, 20);
            });
        }
    });

    itemComponentRegistry.registerCustomComponent("naruto:smoke_bomb_use", {
        onUse(ev) {
            const p = ev.source;
            if (p?.typeId !== "minecraft:player") return;
            system.run(() => {
                const cd = checkCooldown(p, "smoke_bomb", 40);
                if (!cd.ok) return;
                if (!consumeOneHeldItem(p, "naruto:smoke_bomb")) return;
                const dim = p.dimension;
                const center = p.location;
                p.addEffect("invisibility", 80, { amplifier: 0, showParticles: false });
                safePlaySound(p, "random.fizz", { volume: 0.8, pitch: 0.6 });
                for (let i = 0; i < 6; i++) {
                    safeSpawnParticle(dim, "minecraft:large_smoke", {
                        x: center.x + (Math.random() - 0.5) * 3,
                        y: center.y + 1,
                        z: center.z + (Math.random() - 0.5) * 3
                    });
                }
                try {
                    const nearby = dim.getEntities({ location: center, maxDistance: 6 });
                    for (const ent of nearby) {
                        if (ent.id !== p.id && ent.isValid) {
                            ent.addEffect("blindness", 60, { amplifier: 0, showParticles: false });
                        }
                    }
                } catch {
                    // ignore
                }
            });
        }
    });

    itemComponentRegistry.registerCustomComponent("naruto:flash_bomb_use", {
        onUse(ev) {
            const p = ev.source;
            if (p?.typeId !== "minecraft:player") return;
            system.run(() => {
                const cd = checkCooldown(p, "flash_bomb", 50);
                if (!cd.ok) return;
                if (!consumeOneHeldItem(p, "naruto:flash_bomb")) return;
                const dim = p.dimension;
                const center = p.location;
                safePlaySound(p, "random.explode", { volume: 0.6, pitch: 1.8 });
                safeSpawnParticle(dim, "minecraft:flash", { x: center.x, y: center.y + 1.2, z: center.z });
                try {
                    const nearby = dim.getEntities({ location: center, maxDistance: 8 });
                    for (const ent of nearby) {
                        if (ent.id !== p.id && ent.isValid) {
                            ent.addEffect("blindness", 100, { amplifier: 0, showParticles: false });
                            ent.addEffect("slowness", 60, { amplifier: 0, showParticles: false });
                        }
                    }
                } catch {
                    // ignore
                }
            });
        }
    });

    itemComponentRegistry.registerCustomComponent("naruto:poison_flask_use", {
        onUse(ev) {
            const p = ev.source;
            if (p?.typeId !== "minecraft:player") return;
            system.run(() => {
                if (!consumeOneHeldItem(p, "naruto:sasori_poison_flask")) return;
                poisonCoatUntilMap.set(p.id, system.currentTick + 600); // 30s
                safePlaySound(p, "random.drink", { volume: 0.7, pitch: 0.8 });
                p.sendMessage("§5[Độc Sasori] §fĐã tẩm kịch độc lên vũ khí trong §e30 giây§f!");
            });
        }
    });

    itemComponentRegistry.registerCustomComponent("naruto:hiramekarei_use", {
        onUse(ev) {
            const p = ev.source;
            if (p?.typeId !== "minecraft:player") return;
            system.run(() => {
                const cd = checkCooldown(p, "hiramekarei", 100);
                if (!cd.ok) {
                    p.sendMessage(`§b[Song Đao Hiramekarei] §fĐang hồi chiêu (${cd.left}s).`);
                    return;
                }
                if (!consumeChakra(p, 22, system.currentTick)) {
                    p.sendMessage("§c[Hiramekarei] §fKhông đủ Chakra (cần 22).");
                    return;
                }
                const dir = p.getViewDirection();
                const center = { x: p.location.x + dir.x * 3, y: p.location.y + 1, z: p.location.z + dir.z * 3 };
                safePlaySound(p, "random.explode", { volume: 0.8, pitch: 1.4 });
                safeSpawnParticle(p.dimension, "minecraft:water_evaporation_bucket_emitter", center);
                try {
                    const nearby = p.dimension.getEntities({ location: center, maxDistance: 5.5 });
                    for (const ent of nearby) {
                        if (ent.id !== p.id && ent.isValid) {
                            ent.applyDamage(11, { cause: "entityAttack", damagingEntity: p });
                            ent.applyKnockback({ x: dir.x * 1.4, z: dir.z * 1.4 }, 0.35);
                        }
                    }
                } catch {
                    // ignore
                }
            });
        }
    });

    itemComponentRegistry.registerCustomComponent("naruto:gunbai_use", {
        onUse(ev) {
            const p = ev.source;
            if (p?.typeId !== "minecraft:player") return;
            system.run(() => {
                const cd = checkCooldown(p, "gunbai", 120);
                if (!cd.ok) {
                    p.sendMessage(`§c[Quạt Gunbai] §fĐang hồi chiêu (${cd.left}s).`);
                    return;
                }
                if (!consumeChakra(p, 20, system.currentTick)) {
                    p.sendMessage("§c[Quạt Gunbai] §fKhông đủ Chakra (cần 20).");
                    return;
                }
                const dir = p.getViewDirection();
                const center = p.location;
                safePlaySound(p, "item.trident.riptide_2", { volume: 0.8, pitch: 0.9 });
                safeSpawnParticle(p.dimension, "minecraft:wind_explosion_emitter", {
                    x: center.x + dir.x * 2,
                    y: center.y + 1,
                    z: center.z + dir.z * 2
                });
                try {
                    const nearby = p.dimension.getEntities({ location: center, maxDistance: 7 });
                    for (const ent of nearby) {
                        if (ent.id !== p.id && ent.isValid) {
                            ent.applyDamage(8, { cause: "entityAttack", damagingEntity: p });
                            ent.applyKnockback({ x: dir.x * 1.9, z: dir.z * 1.9 }, 0.45);
                        }
                    }
                } catch {
                    // ignore
                }
            });
        }
    });

    itemComponentRegistry.registerCustomComponent("naruto:obito_mask_use", {
        onUse(ev) {
            const p = ev.source;
            if (p?.typeId !== "minecraft:player") return;
            system.run(() => {
                const now = system.currentTick;
                const ready = kamuiCooldownMap.get(p.id) ?? 0;
                if (now < ready) {
                    p.sendMessage(`§e[Kamui] §fĐang hồi chiêu (${((ready - now) / 20).toFixed(1)}s).`);
                    return;
                }
                if (!consumeChakra(p, 25, now)) {
                    p.sendMessage("§c[Kamui] §fKhông đủ Chakra (cần 25).");
                    return;
                }
                kamuiCooldownMap.set(p.id, now + 500); // 25s
                kamuiInvulnUntilMap.set(p.id, now + 24); // ~1.2s
                p.addEffect("invisibility", 24, { amplifier: 0, showParticles: false });
                safePlaySound(p, "mob.endermen.portal", { volume: 0.7, pitch: 0.8 });
                p.sendMessage("§5[Mặt Nạ Obito] §fKích hoạt Hư Vô Kamui (miễn sát thương 1 giây)!");
            });
        }
    });
}

export function registerEquipmentHooks() {
    registerComboCleanup();
    if (equipmentHooksRegistered) {
        return;
    }
    equipmentHooksRegistered = true;

    // 1. Defensive pickup/drop hooks for Akatsuki Rings
    world.afterEvents.entityItemPickup?.subscribe((ev) => {
        const entity = ev.entity;
        if (entity?.typeId === "minecraft:player") {
            system.run(() => syncPlayerRingsFromInventory(entity, true));
        }
    });
    world.afterEvents.entityItemDrop?.subscribe((ev) => {
        const entity = ev.entity;
        if (entity?.typeId === "minecraft:player") {
            system.run(() => syncPlayerRingsFromInventory(entity, false));
        }
    });

    // 2. Food restoration bonuses (Ramen / Dango)
    world.afterEvents.itemCompleteUse.subscribe((ev) => {
        const p = ev.source;
        if (p?.typeId !== "minecraft:player") return;
        const id = ev.itemStack?.typeId;
        if (id === "naruto:ichiraku_ramen") {
            restoreChakra(p, 80);
            p.sendMessage("§6[Mì Ramen Ichiraku] §fHồi phục §b+80 Chakra§f!");
        } else if (id === "naruto:ramen_special") {
            restoreChakra(p, 160);
            p.addEffect("regeneration", 100, { amplifier: 0, showParticles: false });
            p.sendMessage("§6[Ramen Đặc Biệt] §fHồi phục §b+160 Chakra §fvà Sinh lực!");
        } else if (id === "naruto:dango") {
            restoreChakra(p, 45);
        }
    });

    // 3. Weapon hit effects
    world.afterEvents.entityHitEntity.subscribe((ev) => {
        const attacker = ev.damagingEntity;
        const target = ev.hitEntity;
        if (!attacker?.isValid || attacker.typeId !== "minecraft:player" || !target?.isValid) {
            return;
        }
        const now = system.currentTick;
        const inv = attacker.getComponent("inventory")?.container;
        const held = inv?.getItem(attacker.selectedSlotIndex);
        const heldId = String(held?.typeId ?? "");
        handleWeaponComboHit(attacker, target, heldId);
        const rings = getPlayerRings(attacker);

        // Ring Gyoku +15% melee
        if (rings.has("naruto:ring_gyoku")) {
            try {
                target.applyDamage(1.5, { cause: "entityAttack", damagingEntity: attacker });
            } catch {
                // ignore
            }
        }

        // Poison coat from Sasori flask
        if ((poisonCoatUntilMap.get(attacker.id) ?? 0) > now) {
            try {
                target.addEffect("poison", 100, { amplifier: 1, showParticles: true });
            } catch {
                // ignore
            }
        }

        if (heldId === "naruto:samehada") {
            restoreChakra(attacker, 8);
            if (target.typeId === "minecraft:player") {
                const tc = Number(target.getDynamicProperty(PLAYER_DP.CHAKRA) ?? 0);
                target.setDynamicProperty(PLAYER_DP.CHAKRA, Math.max(0, tc - 8));
            }
        } else if (heldId === "naruto:kubikiribocho") {
            const hp = attacker.getComponent("minecraft:health");
            if (hp && hp.currentValue < hp.effectiveMax) {
                hp.setCurrentValue(Math.min(hp.effectiveMax, hp.currentValue + 1.5));
            }
        } else if (heldId === "naruto:kiba_blade") {
            const wet = attacker.isInWater || isRainingInDimension(attacker);
            if (wet) {
                try {
                    target.applyDamage(4, { cause: "lightning", damagingEntity: attacker });
                    safeSpawnParticle(target.dimension, "minecraft:electric_spark_particle", {
                        x: target.location.x,
                        y: target.location.y + 1,
                        z: target.location.z
                    });
                } catch {
                    // ignore
                }
            }
        } else if (heldId === "naruto:nuibari") {
            try {
                target.addEffect("slowness", 60, { amplifier: 1, showParticles: false });
            } catch {
                // ignore
            }
        } else if (heldId === "naruto:shibuki") {
            if (!pendingShibukiTargets.has(target.id)) {
                pendingShibukiTargets.set(target.id, true);
                const dim = target.dimension;
                system.runTimeout(() => {
                    pendingShibukiTargets.delete(target.id);
                    if (target?.isValid) {
                        triggerNonGriefExplosion(dim, target.location, 2.0, attacker, 9);
                    }
                }, 60);
            }
        } else if (heldId === "naruto:kabutowari") {
            try {
                target.applyDamage(3, { cause: "entityAttack", damagingEntity: attacker });
                target.addEffect("weakness", 40, { amplifier: 0, showParticles: false });
            } catch {
                // ignore
            }
        } else if (heldId === "naruto:hidan_scythe") {
            try {
                const dx = attacker.location.x - target.location.x;
                const dz = attacker.location.z - target.location.z;
                const len = Math.max(0.2, Math.hypot(dx, dz));
                target.applyKnockback({ x: (dx / len) * 0.85, z: (dz / len) * 0.85 }, 0.15);
                target.addEffect("wither", 60, { amplifier: 0, showParticles: false });
            } catch {
                // ignore
            }
        }
    });

    // 4. Defensive armor & ring mitigation
    if (world.beforeEvents.entityHurt) {
        world.beforeEvents.entityHurt.subscribe((ev) => {
            const ent = ev.hurtEntity;
            if (!ent?.isValid || ent.typeId !== "minecraft:player") {
                return;
            }
            const now = system.currentTick;
            // Kamui 1s invulnerability
            if ((kamuiInvulnUntilMap.get(ent.id) ?? 0) > now) {
                ev.cancel = true;
                return;
            }
            const cause = String(ev.damageSource?.cause ?? "").toLowerCase();
            const rings = getPlayerRings(ent);
            const armor = getCachedArmor(ent);
            let mult = 1.0;
            if (rings.has("naruto:ring_byaku") && cause === "fall") {
                mult *= 0.75;
            }
            if (rings.has("naruto:ring_shu") && (cause === "fire" || cause === "firetick" || cause === "magic")) {
                mult *= 0.80;
            }
            if (isFullJoninSet(armor) && cause === "projectile") {
                mult *= 0.85;
            }
            if (armor.head === "naruto:anbu_mask" && cause === "magic") {
                mult *= 0.80;
            }
            if (mult < 1.0) {
                try {
                    ev.damage = Math.max(0, ev.damage * mult);
                } catch {
                    // ignore if read-only
                }
            }
        });
    }
}

export function processEquipmentTick(player, currentTick) {
    if (!player?.isValid) {
        return;
    }
    // Quét giáp & nhẫn mỗi 40 ticks (2 giây) để tối ưu FPS mobile
    if (currentTick % 40 !== 0) {
        return;
    }
    const armor = getEquipmentIds(player);
    armorCacheMap.set(player.id, armor);
    syncPlayerRingsFromInventory(player, true);
    const rings = getPlayerRings(player);

    // Mặt nạ ANBU chống độc / mù (bão cát, tro)
    if (armor.head === "naruto:anbu_mask") {
        try {
            player.removeEffect("blindness");
            player.removeEffect("poison");
        } catch {
            // ignore
        }
    }
    if (isFullAnbuSet(armor)) {
        player.addEffect("speed", 60, { amplifier: 0, showParticles: false });
    }
    if (isFullJoninSet(armor)) {
        // Giảm lạnh khi có set Jonin (chuẩn bị cho Giai đoạn 5)
        const cold = Number(player.getDynamicProperty(PLAYER_DP.COLD_LEVEL) ?? 0);
        if (cold > 0) {
            player.setDynamicProperty(PLAYER_DP.COLD_LEVEL, Math.max(0, cold - 2));
        }
    }
    if (isFullKageSet(armor)) {
        player.addEffect("resistance", 60, { amplifier: 0, showParticles: false });
    }
    if (rings.has("naruto:ring_sei")) {
        try {
            player.removeEffect("slowness");
        } catch {
            // ignore
        }
    }
    if (rings.has("naruto:ring_nan") && player.isInWater) {
        player.addEffect("dolphins_grace", 60, { amplifier: 0, showParticles: false });
    }
    if (rings.has("naruto:ring_gen")) {
        const tod = world.getTimeOfDay?.() ?? 6000;
        if (tod < 12000) {
            try {
                const below = player.dimension.getBlock({
                    x: Math.floor(player.location.x),
                    y: Math.floor(player.location.y) - 1,
                    z: Math.floor(player.location.z)
                });
                if (below?.typeId === "minecraft:grass_block") {
                    const hp = player.getComponent("minecraft:health");
                    if (hp && hp.currentValue < hp.effectiveMax) {
                        hp.setCurrentValue(Math.min(hp.effectiveMax, hp.currentValue + 0.5));
                    }
                }
            } catch {
                // ignore
            }
        }
    }
}

export function givePhase4TestKit(player, giveItemFn) {
    const sampleItems = [
        ["naruto:chakra_shard", 16],
        ["naruto:chakra_crystal", 8],
        ["naruto:chakra_iron_ingot", 16],
        ["naruto:chakra_paper", 2],
        ["naruto:ichiraku_ramen", 4],
        ["naruto:chakra_pill", 4],
        ["naruto:akimichi_pills", 3],
        ["naruto:kunai_hiraishin", 1],
        ["naruto:shuriken", 16],
        ["naruto:paper_bomb", 8],
        ["naruto:smoke_bomb", 4],
        ["naruto:samehada", 1],
        ["naruto:kiba_blade", 1],
        ["naruto:hidan_scythe", 1],
        ["naruto:gunbai", 1],
        ["naruto:sasori_poison_flask", 2],
        ["naruto:obito_mask", 1],
        ["naruto:anbu_mask", 1],
        ["naruto:anbu_chest", 1],
        ["naruto:anbu_legs", 1],
        ["naruto:anbu_boots", 1],
        ["naruto:ring_rei", 1],
        ["naruto:ring_ku", 1],
        ["naruto:ryo_coin_100", 5]
    ];
    for (const [id, qty] of sampleItems) {
        giveItemFn(player, id, qty);
    }
}

export function getAllAkatsukiRingIds() {
    return AKATSUKI_RING_IDS;
}
