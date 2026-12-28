import { system, world } from "@minecraft/server";
import { PLAYER_DP, WORLD_DP } from "../config/constants.js";
import { markCombatActivity } from "../chakra.js";
import { checkUchihaSharinganAwakening, getPlayerClanId, getPlayerHungerValue, applyHungerDelta, registerAburameParasite } from "./clan_passives.js";

let hooksRegistered = false;
const guardedDamageSet = new Set();

const SWORD_KUNAI_TOKENS = [
    "sword",
    "kunai",
    "katana",
    "blade",
    "samehada",
    "kubikiribocho",
    "hiramekarei",
    "kiba",
    "nuibari",
    "shibuki",
    "kabutowari",
    "kusanagi",
    "scythe"
];

function isBladeOrKunai(itemStack) {
    if (!itemStack) {
        return false;
    }
    const id = String(itemStack.typeId ?? "").toLowerCase();
    return SWORD_KUNAI_TOKENS.some((tok) => id.includes(tok));
}

function getHeldItem(player) {
    return player.getComponent("inventory")?.container?.getItem(player.selectedSlotIndex);
}

function isSpiderEntity(entity) {
    if (!entity) {
        return false;
    }
    return entity.typeId === "minecraft:spider" || entity.typeId === "minecraft:cave_spider";
}

function safeApplyAdjustedDamage(ev, hurtEntity, newDamage, cause, damagingEntity) {
    const finalDmg = Math.max(0, newDamage);
    if (finalDmg === ev.damage) {
        return;
    }
    try {
        ev.damage = finalDmg;
    } catch {
        // Fallback nếu runtime báo damage là getter-only: hủy event gốc rồi gây sát thương mới trong system.run
        if (guardedDamageSet.has(hurtEntity.id)) {
            return;
        }
        ev.cancel = true;
        system.run(() => {
            if (!hurtEntity?.isValid) {
                return;
            }
            guardedDamageSet.add(hurtEntity.id);
            try {
                hurtEntity.applyDamage(finalDmg, damagingEntity ? { cause, damagingEntity } : { cause });
            } catch {
                // Bỏ qua nếu entity đã biến mất
            } finally {
                guardedDamageSet.delete(hurtEntity.id);
            }
        });
    }
}

function safeDealBonusDamage(target, amount, owner) {
    if (!target?.isValid || amount <= 0 || guardedDamageSet.has(target.id)) {
        return;
    }
    guardedDamageSet.add(target.id);
    try {
        target.applyDamage(amount, { cause: "entityAttack", damagingEntity: owner });
    } catch {
        // Bỏ qua nếu không thể gây dmg
    } finally {
        guardedDamageSet.delete(target.id);
    }
}

export function registerClanHooks() {
    if (hooksRegistered) {
        return;
    }
    hooksRegistered = true;

    // 1. world.beforeEvents.entityHurt (chuẩn @minecraft/server@2.6.0)
    world.beforeEvents.entityHurt.subscribe((ev) => {
        const hurtEntity = ev.hurtEntity;
        if (!hurtEntity?.isValid || guardedDamageSet.has(hurtEntity.id)) {
            return;
        }

        const cause = String(ev.damageSource?.cause ?? "").toLowerCase();
        const attacker = ev.damageSource?.damagingEntity;
        const currentTick = system.currentTick;

        // Chặn Friendly Fire PvP khi thế giới đang tắt friendly_fire
        if (hurtEntity.typeId === "minecraft:player" && attacker?.typeId === "minecraft:player" && hurtEntity.id !== attacker.id) {
            const allowFf = Boolean(world.getDynamicProperty(WORLD_DP.FRIENDLY_FIRE));
            if (!allowFf) {
                ev.cancel = true;
                return;
            }
        }

        let dmg = ev.damage;
        let changed = false;

        // --- Xử lý nội tại PHÒNG THỦ khi người chơi nhận sát thương ---
        if (hurtEntity.typeId === "minecraft:player") {
            const defClan = getPlayerClanId(hurtEntity);
            markCombatActivity(hurtEntity.id, currentTick);

            // Aburame: Miễn nhiễm độc & giảm 40% sát thương nhện nhẹ
            if (defClan === "aburame") {
                if (cause === "poison") {
                    ev.cancel = true;
                    return;
                }
                if (cause === "entityattack" && isSpiderEntity(attacker)) {
                    dmg *= 0.60;
                    changed = true;
                }
                if (cause === "fire" || cause === "firetick" || cause === "lava" || cause === "campfire") {
                    dmg *= 1.15; // Nhạy cảm lửa +15%
                    changed = true;
                }
            }

            // Kaguya: -30% dmg rơi, -15% dmg cận chiến
            if (defClan === "kaguya") {
                if (cause === "fall") {
                    dmg *= 0.70;
                    changed = true;
                } else if (cause === "entityattack") {
                    dmg *= 0.85;
                    changed = true;
                }
            }
        }

        // --- Xử lý nội tại TẤN CÔNG khi người chơi gây sát thương cận chiến ---
        if (attacker?.typeId === "minecraft:player" && cause === "entityattack") {
            const atkClan = getPlayerClanId(attacker);
            markCombatActivity(attacker.id, currentTick);

            // Chỉ số Thể Thuật: +0.2 dmg cận chiến mỗi điểm
            const statTai = Number(attacker.getDynamicProperty(PLAYER_DP.STAT_TAI) ?? 0);
            if (statTai > 0) {
                dmg += statTai * 0.2;
                changed = true;
            }

            // Hatake: +15% sát thương kiếm / kunai
            if (atkClan === "hatake" && isBladeOrKunai(getHeldItem(attacker))) {
                dmg *= 1.15;
                changed = true;
            }

            // Nara: -10% sát thương cận chiến
            if (atkClan === "nara") {
                dmg *= 0.90;
                changed = true;
            }

            // Akimichi: Đổi điểm đói lấy sức mạnh cận chiến khổng lồ
            if (atkClan === "akimichi") {
                const hunger = getPlayerHungerValue(attacker).value;
                if (hunger >= 16) {
                    dmg *= 1.25;
                    changed = true;
                } else if (hunger >= 12) {
                    dmg *= 1.15;
                    changed = true;
                } else if (hunger >= 8) {
                    dmg *= 1.05;
                    changed = true;
                }
            }
        }

        if (changed) {
            safeApplyAdjustedDamage(ev, hurtEntity, dmg, ev.damageSource?.cause ?? "none", attacker);
        }
    });

    // 2. world.afterEvents.entityHitEntity: Hiệu ứng đặc trưng khi đánh trúng
    world.afterEvents.entityHitEntity.subscribe((ev) => {
        const attacker = ev.damagingEntity;
        const target = ev.hitEntity;
        if (!attacker?.isValid || !target?.isValid || attacker.typeId !== "minecraft:player") {
            return;
        }
        const clan = getPlayerClanId(attacker);
        const heldItem = getHeldItem(attacker);

        // Không đánh đồng đội khi tắt Friendly Fire
        if (target.typeId === "minecraft:player" && !Boolean(world.getDynamicProperty(WORLD_DP.FRIENDLY_FIRE))) {
            return;
        }

        // Hyuga: Tay không gây +4 dmg & rút 8 Chakra địch
        if (clan === "hyuga" && !heldItem) {
            safeDealBonusDamage(target, 4, attacker);
            if (target.typeId === "minecraft:player") {
                const targetChakra = Number(target.getDynamicProperty(PLAYER_DP.CHAKRA) ?? 0);
                target.setDynamicProperty(PLAYER_DP.CHAKRA, Math.max(0, targetChakra - 8));
            }
            try {
                target.dimension.spawnParticle("minecraft:endrod", {
                    x: target.location.x,
                    y: target.location.y + 1.0,
                    z: target.location.z
                });
            } catch {
                // Bỏ qua lỗi hạt
            }
        }

        // Aburame: 25% tỉ lệ ký sinh hút 5 Chakra/s trong 3s
        if (clan === "aburame" && Math.random() < 0.25) {
            registerAburameParasite(target, attacker);
        }
    });

    // 3. world.afterEvents.entityDie: Đếm tổng kills & kiểm tra thức tỉnh Sharingan Uchiha
    world.afterEvents.entityDie.subscribe((ev) => {
        const killer = ev.damageSource?.damagingEntity;
        if (!killer?.isValid || killer.typeId !== "minecraft:player") {
            return;
        }
        const prevKills = Number(killer.getDynamicProperty(PLAYER_DP.KILLS_TOTAL) ?? 0);
        killer.setDynamicProperty(PLAYER_DP.KILLS_TOTAL, prevKills + 1);
        checkUchihaSharinganAwakening(killer);
    });

    // 4. world.afterEvents.itemCompleteUse: Thức ăn cho Senju (+25% hồi máu) & Akimichi (1.4x độ no)
    world.afterEvents.itemCompleteUse.subscribe((ev) => {
        const source = ev.source;
        if (!source?.isValid || source.typeId !== "minecraft:player") {
            return;
        }
        const itemId = String(ev.itemStack?.typeId ?? "");
        // Lọc các item thức ăn thông thường / thức ăn Naruto
        const isLikelyFood =
            itemId.includes("ramen") ||
            itemId.includes("dango") ||
            itemId.includes("bread") ||
            itemId.includes("beef") ||
            itemId.includes("porkchop") ||
            itemId.includes("chicken") ||
            itemId.includes("mutton") ||
            itemId.includes("rabbit") ||
            itemId.includes("cod") ||
            itemId.includes("salmon") ||
            itemId.includes("apple") ||
            itemId.includes("carrot") ||
            itemId.includes("potato") ||
            itemId.includes("cookie") ||
            itemId.includes("pie") ||
            itemId.includes("stew") ||
            itemId.includes("berry") ||
            itemId.includes("melon") ||
            itemId.includes("kelp");

        if (!isLikelyFood) {
            return;
        }

        const clan = getPlayerClanId(source);
        if (clan === "senju") {
            const hpComp = source.getComponent("minecraft:health");
            if (hpComp && hpComp.currentValue < hpComp.effectiveMax) {
                hpComp.setCurrentValue(Math.min(hpComp.effectiveMax, hpComp.currentValue + 2));
            }
        } else if (clan === "akimichi") {
            // Cộng thêm 40% độ no ước tính (+2 điểm đói bonus)
            applyHungerDelta(source, 2);
            try {
                source.dimension.spawnParticle("minecraft:villager_happy", {
                    x: source.location.x,
                    y: source.location.y + 1.2,
                    z: source.location.z
                });
            } catch {
                // Bỏ qua lỗi hạt
            }
        }
    });
}
