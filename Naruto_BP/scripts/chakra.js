import { PLAYER_DP } from "./config/constants.js";
import { computeMaxChakra, getChakraCostMultiplier } from "./stats.js";
import { clamp, isLowMobileMode } from "./utils/helpers.js";
import {
    getClanChakraRegenMultiplier,
    getClanExhaustionTicks,
    getPlayerClanId
} from "./clans/clan_passives.js";

const lastCombatTickMap = new Map();
const wasSleepingMap = new Map();
const focusBurstCooldownMap = new Map();

export function markCombatActivity(playerId, tick) {
    lastCombatTickMap.set(playerId, tick);
}

export function isOutOfCombat(playerId, currentTick) {
    const lastTick = lastCombatTickMap.get(playerId) ?? -9999;
    return currentTick - lastTick >= 100;
}

export function consumeChakra(player, baseCost, currentTick = 0) {
    if (!player?.isValid) {
        return false;
    }
    const maxChakra = computeMaxChakra(player);
    const current = Number(player.getDynamicProperty(PLAYER_DP.CHAKRA) ?? maxChakra);
    const finalCost = Math.max(1, Math.round(baseCost * getChakraCostMultiplier(player)));

    if (current < finalCost) {
        return false;
    }

    const next = current - finalCost;
    player.setDynamicProperty(PLAYER_DP.CHAKRA, next);
    markCombatActivity(player.id, currentTick);

    if (next === 0) {
        const exhaustTicks = getClanExhaustionTicks(player);
        const isUzumaki = getPlayerClanId(player) === "uzumaki";
        player.addEffect("slowness", exhaustTicks, { amplifier: 0, showParticles: false });
        if (!isUzumaki) {
            player.addEffect("mining_fatigue", exhaustTicks, { amplifier: 0, showParticles: false });
        }
        const secs = Math.round(exhaustTicks / 20);
        player.sendMessage(`§c[Chakra] §fCạn kiệt Chakra! Bị giảm tốc trong ${secs} giây.`);
    }
    return true;
}

export function restoreChakra(player, amount) {
    if (!player?.isValid || amount <= 0) {
        return 0;
    }
    const maxChakra = computeMaxChakra(player);
    const current = Number(player.getDynamicProperty(PLAYER_DP.CHAKRA) ?? 0);
    const next = clamp(current + amount, 0, maxChakra);
    player.setDynamicProperty(PLAYER_DP.CHAKRA, next);
    return next - current;
}

export function tryActivateChakraFocus(player, currentTick) {
    if (!player?.isValid) {
        return false;
    }
    const readyTick = focusBurstCooldownMap.get(player.id) ?? 0;
    if (currentTick < readyTick) {
        const secLeft = ((readyTick - currentTick) / 20).toFixed(1);
        player.sendMessage(`§e[Ngọc Chakra] §fĐang hồi chiêu (${secLeft}s).`);
        return false;
    }

    const maxChakra = computeMaxChakra(player);
    const current = Number(player.getDynamicProperty(PLAYER_DP.CHAKRA) ?? 0);
    if (current >= maxChakra) {
        player.sendMessage("§b[Ngọc Chakra] §fChakra của bạn đã đầy!");
        return false;
    }

    const statMed = Number(player.getDynamicProperty(PLAYER_DP.STAT_MED) ?? 0);
    const regenMult = getClanChakraRegenMultiplier(player);
    const burst = Math.round((25 + statMed * 1.5) * regenMult);
    const gained = restoreChakra(player, burst);
    focusBurstCooldownMap.set(player.id, currentTick + 100); // 5 giây cooldown

    player.addEffect("regeneration", 40, { amplifier: 0, showParticles: false });
    try {
        player.playSound("random.orb", { volume: 0.7, pitch: 1.3 });
        if (!isLowMobileMode()) {
            player.dimension.spawnParticle("minecraft:villager_happy", {
                x: player.location.x,
                y: player.location.y + 1.1,
                z: player.location.z
            });
        }
    } catch {
        // Bỏ qua lỗi âm thanh/hạt
    }

    player.sendMessage(`§b[Ngọc Chakra] §fTập trung thành công! Hồi §a+${Math.round(gained)} Chakra§f.`);
    return true;
}

export function processChakraTick(player, currentTick) {
    if (!player?.isValid) {
        return;
    }

    // Ngủ trên giường hồi 100% Chakra và giảm 10 mỏi mắt ms_strain
    const isSleeping = Boolean(player.isSleeping);
    const wasSleeping = wasSleepingMap.get(player.id) === true;
    wasSleepingMap.set(player.id, isSleeping);
    if (wasSleeping && !isSleeping) {
        const maxC = computeMaxChakra(player);
        player.setDynamicProperty(PLAYER_DP.CHAKRA, maxC);
        const strain = Number(player.getDynamicProperty(PLAYER_DP.MS_STRAIN) ?? 0);
        if (strain > 0) {
            player.setDynamicProperty(PLAYER_DP.MS_STRAIN, Math.max(0, strain - 10));
        }
        player.sendMessage("§b[Nghỉ Ngơi] §fĐã hồi đầy 100% Chakra sau giấc ngủ!");
        return;
    }

    const maxChakra = computeMaxChakra(player);
    const current = Number(player.getDynamicProperty(PLAYER_DP.CHAKRA) ?? maxChakra);
    const statMed = Number(player.getDynamicProperty(PLAYER_DP.STAT_MED) ?? 0);
    const regenMult = getClanChakraRegenMultiplier(player);
    const outOfCombat = isOutOfCombat(player.id, currentTick);

    const vel = player.getVelocity();
    const isStillOnGround = player.isOnGround !== false && Math.hypot(vel.x, vel.z) < 0.08;
    const isSneakingStill = player.isSneaking && isStillOnGround && outOfCombat;
    const heldItem = player.getComponent("inventory")?.container?.getItem(player.selectedSlotIndex);
    const holdingFocus = heldItem?.typeId === "naruto:chakra_focus";

    if (isSneakingStill || holdingFocus) {
        const medBonus = Math.floor(statMed * 0.16);
        const gain = Math.round((6 + medBonus) * regenMult);
        if (current < maxChakra) {
            restoreChakra(player, gain);
            if (!isLowMobileMode()) {
                try {
                    player.dimension.spawnParticle("minecraft:villager_happy", {
                        x: player.location.x,
                        y: player.location.y + 1.0,
                        z: player.location.z
                    });
                } catch {
                    // Bỏ qua lỗi hạt
                }
            }
        }
        return;
    }

    if (outOfCombat && current < maxChakra) {
        const passiveGain = Math.max(1, Math.round(1 * regenMult));
        // Uzumaki nhận nhịp bonus thêm mỗi 2 giây (40 ticks)
        if (regenMult > 1 && currentTick % 40 === 0) {
            restoreChakra(player, passiveGain + 1);
        } else {
            restoreChakra(player, passiveGain);
        }
    }
}
