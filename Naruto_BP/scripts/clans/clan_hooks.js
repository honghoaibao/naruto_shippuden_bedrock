import { system, world } from "@minecraft/server";
import { PLAYER_DP, WORLD_DP } from "../config/constants.js";
import { markCombatActivity } from "../chakra.js";
import { addNinjaXp } from "../rank.js";
import { isLowMobileMode } from "../utils/helpers.js";
import {
    applyHungerDelta,
    checkUchihaSharinganAwakening,
    getPlayerClanId,
    getPlayerHungerValue,
    registerAburameParasite
} from "./clan_passives.js";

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

const FOOD_NUTRITION_MAP = {
    "minecraft:cooked_beef": 8,
    "minecraft:cooked_porkchop": 8,
    "minecraft:pumpkin_pie": 8,
    "minecraft:rabbit_stew": 10,
    "minecraft:golden_carrot": 6,
    "minecraft:cooked_mutton": 6,
    "minecraft:cooked_chicken": 6,
    "minecraft:cooked_salmon": 6,
    "minecraft:mushroom_stew": 6,
    "minecraft:suspicious_stew": 6,
    "minecraft:beetroot_soup": 6,
    "minecraft:honey_bottle": 6,
    "minecraft:bread": 5,
    "minecraft:cooked_cod": 5,
    "minecraft:cooked_rabbit": 5,
    "minecraft:baked_potato": 5,
    "minecraft:apple": 4,
    "minecraft:golden_apple": 4,
    "minecraft:enchanted_golden_apple": 4,
    "minecraft:chorus_fruit": 4,
    "minecraft:carrot": 3,
    "minecraft:beef": 3,
    "minecraft:porkchop": 3,
    "minecraft:cookie": 2,
    "minecraft:melon_slice": 2,
    "minecraft:sweet_berries": 2,
    "minecraft:glow_berries": 2,
    "minecraft:chicken": 2,
    "minecraft:mutton": 2,
    "minecraft:rabbit": 3,
    "minecraft:cod": 2,
    "minecraft:salmon": 2,
    "minecraft:tropical_fish": 1,
    "minecraft:beetroot": 1,
    "minecraft:dried_kelp": 1
};

const BOSS_ENTITY_IDS = new Set([
    "minecraft:wither",
    "minecraft:ender_dragon",
    "minecraft:warden"
]);

function getFoodNutrition(itemId) {
    if (itemId in FOOD_NUTRITION_MAP) {
        return FOOD_NUTRITION_MAP[itemId];
    }
    if (itemId.includes("ramen") || itemId.includes("dango")) {
        return 6;
    }
    return 0;
}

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

    world.beforeEvents.entityHurt.subscribe((ev) => {
        const hurtEntity = ev.hurtEntity;
        if (!hurtEntity?.isValid || guardedDamageSet.has(hurtEntity.id)) {
            return;
        }

        const cause = String(ev.damageSource?.cause ?? "").toLowerCase();
        const attacker = ev.damageSource?.damagingEntity;
        const currentTick = system.currentTick;

        // Chặn Friendly Fire PvP (bao gồm cả projectile)
        if (hurtEntity.typeId === "minecraft:player" && attacker?.typeId === "minecraft:player" && hurtEntity.id !== attacker.id) {
            const allowFf = Boolean(world.getDynamicProperty(WORLD_DP.FRIENDLY_FIRE));
            if (!allowFf) {
                ev.cancel = true;
                return;
            }
        }

        let dmg = ev.damage;
        let changed = false;

        if (hurtEntity.typeId === "minecraft:player") {
            const defClan = getPlayerClanId(hurtEntity);
            markCombatActivity(hurtEntity.id, currentTick);

            if (defClan === "aburame") {
                if (cause === "poison") {
                    ev.cancel = true;
                    system.run(() => {
                        if (hurtEntity?.isValid) {
                            try {
                                hurtEntity.removeEffect("poison");
                            } catch {
                                // Bỏ qua
                            }
                        }
                    });
                    return;
                }
                if (cause === "entityattack" && isSpiderEntity(attacker)) {
                    dmg *= 0.60;
                    changed = true;
                }
                if (cause === "fire" || cause === "firetick" || cause === "lava" || cause === "campfire") {
                    dmg *= 1.15;
                    changed = true;
                }
            }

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

        if (attacker?.typeId === "minecraft:player" && cause === "entityattack") {
            const atkClan = getPlayerClanId(attacker);
            markCombatActivity(attacker.id, currentTick);

            const statTai = Number(attacker.getDynamicProperty(PLAYER_DP.STAT_TAI) ?? 0);
            if (statTai > 0) {
                dmg += statTai * 0.2;
                changed = true;
            }

            if (atkClan === "hatake" && isBladeOrKunai(getHeldItem(attacker))) {
                dmg *= 1.15;
                changed = true;
            }

            if (atkClan === "nara") {
                dmg *= 0.90;
                changed = true;
            }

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

    world.afterEvents.entityHitEntity.subscribe((ev) => {
        const attacker = ev.damagingEntity;
        const target = ev.hitEntity;
        if (!attacker?.isValid || !target?.isValid || attacker.typeId !== "minecraft:player") {
            return;
        }
        const clan = getPlayerClanId(attacker);
        const heldItem = getHeldItem(attacker);

        if (target.typeId === "minecraft:player" && !Boolean(world.getDynamicProperty(WORLD_DP.FRIENDLY_FIRE))) {
            return;
        }

        if (clan === "hyuga" && !heldItem) {
            safeDealBonusDamage(target, 4, attacker);
            if (target.typeId === "minecraft:player") {
                const targetChakra = Number(target.getDynamicProperty(PLAYER_DP.CHAKRA) ?? 0);
                target.setDynamicProperty(PLAYER_DP.CHAKRA, Math.max(0, targetChakra - 8));
            }
            if (!isLowMobileMode()) {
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
        }

        if (clan === "aburame" && Math.random() < 0.25) {
            registerAburameParasite(target, attacker);
        }
    });

    world.afterEvents.entityDie.subscribe((ev) => {
        const killer = ev.damageSource?.damagingEntity;
        const dead = ev.deadEntity;
        if (!killer?.isValid || killer.typeId !== "minecraft:player") {
            return;
        }
        const prevKills = Number(killer.getDynamicProperty(PLAYER_DP.KILLS_TOTAL) ?? 0);
        killer.setDynamicProperty(PLAYER_DP.KILLS_TOTAL, prevKills + 1);

        // Thưởng XP sinh tồn khi hạ mob/boss để người chơi tiến triển tự nhiên
        const deadId = String(dead?.typeId ?? "");
        const xpReward = BOSS_ENTITY_IDS.has(deadId) ? 25 : 5;
        addNinjaXp(killer, xpReward, false);

        checkUchihaSharinganAwakening(killer);
    });

    world.afterEvents.itemCompleteUse.subscribe((ev) => {
        const source = ev.source;
        if (!source?.isValid || source.typeId !== "minecraft:player") {
            return;
        }
        const itemId = String(ev.itemStack?.typeId ?? "").toLowerCase();
        const nutrition = getFoodNutrition(itemId);
        if (nutrition <= 0) {
            return;
        }

        const clan = getPlayerClanId(source);
        if (clan === "senju") {
            const healBonus = Math.max(1, Math.round(nutrition * 0.25));
            const hpComp = source.getComponent("minecraft:health");
            if (hpComp && hpComp.currentValue < hpComp.effectiveMax) {
                hpComp.setCurrentValue(Math.min(hpComp.effectiveMax, hpComp.currentValue + healBonus));
            }
        } else if (clan === "akimichi") {
            const hungerBonus = Math.max(1, Math.round(nutrition * 0.4));
            applyHungerDelta(source, hungerBonus);
            if (!isLowMobileMode()) {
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
        }
    });
}
