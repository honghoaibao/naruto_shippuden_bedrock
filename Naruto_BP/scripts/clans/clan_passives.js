import { world } from "@minecraft/server";
import { PLAYER_DP, WORLD_DP } from "../config/constants.js";
import { getPlayerJsonArray } from "../utils/storage.js";

// Lưu trữ tạm thời trong bộ nhớ (không phát sinh Dynamic Property mới)
const aburameParasiteMap = new Map(); // targetEntityId -> { ownerId, ticksLeft, isPlayerTarget }
const senjuRegenCounterMap = new Map(); // playerId -> seconds counter
const yamanakaAuraCounterMap = new Map(); // playerId -> seconds counter
const uzumakiCombatHungerMap = new Map(); // playerId -> ticks counter
const akimichiCombatHungerMap = new Map(); // playerId -> ticks counter
const lastDarkStateMap = new Map(); // playerId -> boolean

export function getPlayerClanId(player) {
    return String(player.getDynamicProperty(PLAYER_DP.CLAN) ?? "civilian");
}

export function isBloodMoonActive() {
    return String(world.getDynamicProperty(WORLD_DP.ACTIVE_DISASTER) ?? "none") === "blood_moon";
}

export function isNightTime() {
    try {
        const tod = world.getTimeOfDay();
        return tod >= 13000 && tod <= 23000;
    } catch {
        return false;
    }
}

export function isUnderShadeOrCanopy(player) {
    try {
        const dim = player.dimension;
        const bx = Math.floor(player.location.x);
        const by = Math.floor(player.location.y) + 2;
        const bz = Math.floor(player.location.z);
        const maxY = dim.heightRange.max - 1;
        for (let dy = 0; dy <= 10; dy++) {
            const y = by + dy;
            if (y > maxY) {
                break;
            }
            const block = dim.getBlock({ x: bx, y, z: bz });
            if (block && !block.isAir && block.typeId !== "minecraft:water") {
                return true;
            }
        }
    } catch {
        return false;
    }
    return false;
}

/**
 * Kiểm tra trạng thái bóng tối cho tộc Nara (đêm, Huyết Nguyệt, dưới tán cây/mái, hoặc hang sâu Y <= 55).
 */
export function isPlayerInDarknessOrShade(player) {
    if (isBloodMoonActive()) {
        return { active: true, reason: "Huyết Nguyệt" };
    }
    if (isNightTime()) {
        return { active: true, reason: "Ban đêm" };
    }
    if (player.location.y <= 55) {
        return { active: true, reason: "Hang tối" };
    }
    if (isUnderShadeOrCanopy(player)) {
        return { active: true, reason: "Bóng râm" };
    }
    return { active: false, reason: "" };
}

export function getNaraDarknessCached(playerId) {
    return lastDarkStateMap.get(playerId) === true;
}

// ======================================================
// CÁC HÀM HỆ SỐ DÙNG CHUNG CHO GIAI ĐOẠN 4 - 10
// ======================================================

export function getClanCooldownMultiplier(player) {
    const clan = getPlayerClanId(player);
    let mult = 1.0;
    if (clan === "uchiha") {
        mult *= 0.90;
        if (isBloodMoonActive()) {
            mult *= 0.95; // Buff thêm nhẹ trong đêm Huyết Nguyệt
        }
    }
    return mult;
}

export function getClanElementDamageMultiplier(player, element) {
    const clan = getPlayerClanId(player);
    let mult = 1.0;
    if (clan === "uchiha" && element === "fire") {
        mult *= 1.15;
        if (isBloodMoonActive()) {
            mult *= 1.10;
        }
    }
    return mult;
}

export function getClanChakraCostMultiplier(player) {
    const clan = getPlayerClanId(player);
    if (clan === "nara" && isPlayerInDarknessOrShade(player).active) {
        return 0.85;
    }
    return 1.0;
}

export function getClanChakraRegenMultiplier(player) {
    const clan = getPlayerClanId(player);
    return clan === "uzumaki" ? 1.25 : 1.0;
}

export function getClanMaxClones(player) {
    return getPlayerClanId(player) === "uzumaki" ? 4 : 3;
}

export function getClanQuestXpMultiplier(player) {
    return getPlayerClanId(player) === "nara" ? 1.20 : 1.0;
}

export function getClanBindDurationMultiplier(player) {
    const clan = getPlayerClanId(player);
    if (clan === "nara" && isPlayerInDarknessOrShade(player).active) {
        return 1.20;
    }
    return 1.0;
}

export function getClanBijuuBondMultiplier(player) {
    return getPlayerClanId(player) === "uzumaki" ? 1.30 : 1.0;
}

export function getClanExhaustionTicks(player) {
    return getPlayerClanId(player) === "uzumaki" ? 40 : 80;
}

export function getClanRangedJutsuMultiplier(player) {
    return getPlayerClanId(player) === "hyuga" ? 0.90 : 1.0;
}

export function getClanJutsuXpCostMultiplier(player, category = "normal") {
    const clan = getPlayerClanId(player);
    if (clan === "hatake") {
        return 0.80;
    }
    if (clan === "senju" && category === "genjutsu") {
        return 1.20;
    }
    return 1.0;
}

export function getClanShopDiscountMultiplier(player) {
    return getPlayerClanId(player) === "civilian" ? 0.85 : 1.0;
}

export function getClanGenjutsuEffectiveness(player) {
    const clan = getPlayerClanId(player);
    if (clan === "yamanaka") {
        return 1.25;
    }
    if (clan === "kaguya") {
        return 0.85;
    }
    return 1.0;
}

export function getClanGenjutsuResistanceMultiplier(player) {
    const clan = getPlayerClanId(player);
    if (clan === "yamanaka") {
        return 0.75; // Giảm 25% thời lượng dính ảo thuật
    }
    if (clan === "inuzuka") {
        return 1.10; // Chịu lâu hơn 10%
    }
    return 1.0;
}

export function getClanHealingMultiplier(player) {
    const clan = getPlayerClanId(player);
    if (clan === "senju") {
        return 1.25;
    }
    if (clan === "yamanaka") {
        return 1.20;
    }
    return 1.0;
}

export function isClanLockedFromSharingan(player) {
    return getPlayerClanId(player) === "hyuga";
}

export function getEffectivePlayerMaxHp(player) {
    const clan = getPlayerClanId(player);
    const rankIndex = Number(player.getDynamicProperty(PLAYER_DP.RANK_INDEX) ?? 0);
    if (clan === "senju") {
        return rankIndex >= 3 ? 28 : 24;
    }
    if (clan === "akimichi") {
        return 24;
    }
    if (clan === "yamanaka" || clan === "nara") {
        return 18;
    }
    return 20;
}

export function checkUchihaSharinganAwakening(player) {
    if (!player?.isValid || getPlayerClanId(player) !== "uchiha") {
        return false;
    }
    const stage = Number(player.getDynamicProperty(PLAYER_DP.SHARINGAN_STAGE) ?? 0);
    if (stage >= 1) {
        return false;
    }
    const rankIndex = Number(player.getDynamicProperty(PLAYER_DP.RANK_INDEX) ?? 0);
    const kills = Number(player.getDynamicProperty(PLAYER_DP.KILLS_TOTAL) ?? 0);
    if (rankIndex >= 1 || kills >= 10) {
        player.setDynamicProperty(PLAYER_DP.SHARINGAN_STAGE, 1);
        const kekkei = getPlayerJsonArray(player, PLAYER_DP.KEKKEI_GENKAI);
        if (!kekkei.includes("sharingan")) {
            kekkei.push("sharingan");
            player.setDynamicProperty(PLAYER_DP.KEKKEI_GENKAI, JSON.stringify(kekkei));
        }
        player.sendMessage("§c[Uchiha] §fSharingan (1 Phẩy) đã thức tỉnh trong đôi mắt của bạn!");
        try {
            player.playSound("mob.endermen.stare", { volume: 0.6, pitch: 1.2 });
        } catch {
            // Bỏ qua nếu không phát được âm thanh
        }
        return true;
    }
    return false;
}

/**
 * Truy vấn toàn bộ Sói thuần hóa (minecraft:is_tamed chuẩn 26.10) thuộc sở hữu người chơi Inuzuka.
 */
export function getInuzukaTamedWolves(player, maxDistance = 24) {
    const results = [];
    try {
        const wolves = player.dimension.getEntities({
            type: "minecraft:wolf",
            location: player.location,
            maxDistance
        });
        for (const wolf of wolves) {
            if (!wolf?.isValid) {
                continue;
            }
            const tameable = wolf.getComponent("minecraft:tameable");
            const isTamed = wolf.hasComponent("minecraft:is_tamed") || Boolean(tameable?.isTamed);
            if (!isTamed) {
                continue;
            }
            const ownerId = tameable?.tamedToPlayerId ?? tameable?.tamedToPlayer?.id;
            if (ownerId && ownerId === player.id) {
                results.push(wolf);
            }
        }
    } catch {
        // Bỏ qua nếu chunk chưa nạp đầy đủ
    }
    return results;
}

export function registerAburameParasite(targetEntity, ownerPlayer) {
    if (!targetEntity?.isValid || !ownerPlayer?.isValid) {
        return;
    }
    aburameParasiteMap.set(targetEntity.id, {
        ownerId: ownerPlayer.id,
        entity: targetEntity,
        ticksLeft: 3, // 3 giây (tick mỗi 20 ticks)
        isPlayerTarget: targetEntity.typeId === "minecraft:player"
    });
    ownerPlayer.sendMessage("§2[Aburame] §fBọ Kikaichu đã ký sinh mục tiêu (hút Chakra trong 3s)!");
    try {
        targetEntity.dimension.spawnParticle("minecraft:basic_smoke_particle", {
            x: targetEntity.location.x,
            y: targetEntity.location.y + 1.0,
            z: targetEntity.location.z
        });
    } catch {
        // Bỏ qua lỗi hạt
    }
}

export function getPlayerHungerValue(player) {
    const comp =
        player.getComponent("minecraft:player.hunger") ??
        player.getComponent("minecraft:hunger") ??
        player.getComponent("player.hunger") ??
        player.getComponent("hunger");
    if (comp && typeof comp.currentValue === "number") {
        return { comp, value: comp.currentValue, max: comp.effectiveMax ?? 20 };
    }
    return { comp: null, value: 20, max: 20 };
}

export function applyHungerDelta(player, delta) {
    const info = getPlayerHungerValue(player);
    if (!info.comp || typeof info.comp.setCurrentValue !== "function") {
        return false;
    }
    const next = Math.max(0, Math.min(info.max, info.value + delta));
    try {
        info.comp.setCurrentValue(next);
        return true;
    } catch {
        return false;
    }
}

export function cleanupClanEffects(player) {
    if (!player?.isValid) {
        return;
    }
    const effectNames = ["health_boost", "speed", "resistance"];
    for (const name of effectNames) {
        try {
            player.removeEffect(name);
        } catch {
            // Bỏ qua nếu không có hiệu ứng
        }
    }
    senjuRegenCounterMap.delete(player.id);
    yamanakaAuraCounterMap.delete(player.id);
    uzumakiCombatHungerMap.delete(player.id);
    akimichiCombatHungerMap.delete(player.id);
    lastDarkStateMap.delete(player.id);
}

/**
 * Chạy mỗi 20 ticks (1 giây) cho toàn bộ người chơi — đúng ngân sách hiệu năng Master Prompt.
 */
export function processClanPassivesTick(player, currentTick, inCombat = false) {
    if (!player?.isValid) {
        return;
    }
    const clan = getPlayerClanId(player);
    const rankIndex = Number(player.getDynamicProperty(PLAYER_DP.RANK_INDEX) ?? 0);
    const statTai = Number(player.getDynamicProperty(PLAYER_DP.STAT_TAI) ?? 0);

    // 1. Uchiha: Kiểm tra thức tỉnh Sharingan tự động
    if (clan === "uchiha") {
        checkUchihaSharinganAwakening(player);
    }

    // 2. Senju: +20% Max HP (+4 tim ở Jonin+) & hồi máu tự nhiên nhanh hơn +25%
    if (clan === "senju") {
        const hbAmp = rankIndex >= 3 ? 1 : 0; // amp 0 = +4 HP (+2 tim), amp 1 = +8 HP (+4 tim)
        player.addEffect("health_boost", 80, { amplifier: hbAmp, showParticles: false });

        const counter = (senjuRegenCounterMap.get(player.id) ?? 0) + 1;
        if (counter >= 4) {
            senjuRegenCounterMap.set(player.id, 0);
            const hpComp = player.getComponent("minecraft:health");
            if (hpComp && hpComp.currentValue < hpComp.effectiveMax) {
                hpComp.setCurrentValue(Math.min(hpComp.effectiveMax, hpComp.currentValue + 1));
            }
        } else {
            senjuRegenCounterMap.set(player.id, counter);
        }
    }

    // 3. Uzumaki: Hao đồ ăn nhanh hơn 10% khi đang giao tranh
    if (clan === "uzumaki" && inCombat) {
        const c = (uzumakiCombatHungerMap.get(player.id) ?? 0) + 1;
        if (c >= 18) {
            uzumakiCombatHungerMap.set(player.id, 0);
            if (!applyHungerDelta(player, -1)) {
                player.addEffect("hunger", 40, { amplifier: 0, showParticles: false });
            }
        } else {
            uzumakiCombatHungerMap.set(player.id, c);
        }
    }

    // 4. Hyuga: Luôn giữ Byakugan trong kekkei_genkai
    if (clan === "hyuga") {
        const kekkei = getPlayerJsonArray(player, PLAYER_DP.KEKKEI_GENKAI);
        if (!kekkei.includes("byakugan")) {
            kekkei.push("byakugan");
            player.setDynamicProperty(PLAYER_DP.KEKKEI_GENKAI, JSON.stringify(kekkei));
        }
    }

    // 5. Akimichi: +2 tim tối đa (+4 HP), hao đói nhanh hơn 25% khi giao tranh
    if (clan === "akimichi") {
        player.addEffect("health_boost", 80, { amplifier: 0, showParticles: false });
        if (inCombat) {
            const c = (akimichiCombatHungerMap.get(player.id) ?? 0) + 1;
            if (c >= 8) {
                akimichiCombatHungerMap.set(player.id, 0);
                if (!applyHungerDelta(player, -1)) {
                    player.addEffect("hunger", 40, { amplifier: 1, showParticles: false });
                }
            } else {
                akimichiCombatHungerMap.set(player.id, c);
            }
        }
    }

    // 6. Yamanaka & Nara: Giới hạn máu tối đa thực tế 18 HP (9 tim = -1 tim)
    if (clan === "yamanaka" || clan === "nara") {
        const hpComp = player.getComponent("minecraft:health");
        if (hpComp && hpComp.currentValue > 18) {
            hpComp.setCurrentValue(18);
        }
    }

    // 7. Yamanaka: Aura hỗ trợ hồi máu nhẹ đồng đội trong bán kính 8 block mỗi 4s
    if (clan === "yamanaka") {
        const counter = (yamanakaAuraCounterMap.get(player.id) ?? 0) + 1;
        if (counter >= 4) {
            yamanakaAuraCounterMap.set(player.id, 0);
            for (const other of world.getAllPlayers()) {
                if (!other?.isValid || other.id === player.id || other.dimension.id !== player.dimension.id) {
                    continue;
                }
                const dist = Math.hypot(
                    other.location.x - player.location.x,
                    other.location.y - player.location.y,
                    other.location.z - player.location.z
                );
                if (dist <= 8) {
                    const hpComp = other.getComponent("minecraft:health");
                    if (hpComp && hpComp.currentValue < hpComp.effectiveMax) {
                        hpComp.setCurrentValue(Math.min(hpComp.effectiveMax, hpComp.currentValue + 1));
                    }
                }
            }
        } else {
            yamanakaAuraCounterMap.set(player.id, counter);
        }
    }

    // 8. Nara: Cập nhật cache bóng tối cho HUD & passive
    if (clan === "nara") {
        const darkInfo = isPlayerInDarknessOrShade(player);
        lastDarkStateMap.set(player.id, darkInfo.active);
    } else {
        lastDarkStateMap.delete(player.id);
    }

    // 9. Aburame: Miễn nhiễm hoàn toàn Poison
    if (clan === "aburame") {
        try {
            player.removeEffect("poison");
        } catch {
            // Bỏ qua nếu không bị độc
        }
    }

    // 10. Inuzuka: Buff tốc chạy chủ nhân & cường hóa Sói đã thuần hóa (is_tamed)
    if (clan === "inuzuka") {
        const wolves = getInuzukaTamedWolves(player, 24);
        for (const wolf of wolves) {
            // Strength I, Speed I, Resistance I, Health Boost (bội 4 HP -> amp 2 = +12 HP)
            wolf.addEffect("strength", 80, { amplifier: 0, showParticles: false });
            wolf.addEffect("speed", 80, { amplifier: 0, showParticles: false });
            wolf.addEffect("resistance", 80, { amplifier: 0, showParticles: false });
            wolf.addEffect("health_boost", 80, { amplifier: 2, showParticles: false });
            if (currentTick % 40 === 0) {
                try {
                    wolf.dimension.spawnParticle("minecraft:heart_particle", {
                        x: wolf.location.x,
                        y: wolf.location.y + 1.0,
                        z: wolf.location.z
                    });
                } catch {
                    // Bỏ qua lỗi hạt
                }
            }
        }
    }

    // 11. Tính gộp mức Speed an toàn (Inuzuka + chỉ số Thể Thuật stat_tai mỗi 15 điểm)
    const taiSpeedTier = Math.floor(statTai / 15); // 0..3
    const inuzukaBonus = clan === "inuzuka" ? 1 : 0;
    const speedLevel = Math.min(2, Math.max(taiSpeedTier, inuzukaBonus));
    if (speedLevel > 0) {
        player.addEffect("speed", 60, { amplifier: speedLevel - 1, showParticles: false });
    }
    const taiJumpTier = Math.floor(statTai / 25); // 0..2
    if (taiJumpTier > 0) {
        player.addEffect("jump_boost", 60, { amplifier: Math.min(1, taiJumpTier - 1), showParticles: false });
    }
}

/**
 * Xử lý bọ ký sinh Kikaichu của Aburame mỗi 20 ticks (1s).
 */
export function processAburameParasitesTick() {
    for (const [targetId, data] of aburameParasiteMap.entries()) {
        const target = data.entity;
        if (!target?.isValid || data.ticksLeft <= 0) {
            aburameParasiteMap.delete(targetId);
            continue;
        }
        const owner = world.getAllPlayers().find((p) => p?.isValid && p.id === data.ownerId);
        if (!owner) {
            aburameParasiteMap.delete(targetId);
            continue;
        }

        let drained = 0;
        if (data.isPlayerTarget) {
            const cur = Number(target.getDynamicProperty(PLAYER_DP.CHAKRA) ?? 0);
            drained = Math.min(5, cur);
            target.setDynamicProperty(PLAYER_DP.CHAKRA, Math.max(0, cur - drained));
        } else {
            // Với mob Minecraft không có Chakra, rút máu nhẹ 2 dmg (1 tim) và chuyển thành Chakra
            drained = 5;
            try {
                target.applyDamage(2, { cause: "magic", damagingEntity: owner });
            } catch {
                // Bỏ qua nếu mob đã chết
            }
        }

        if (drained > 0) {
            const maxChakra = Number(owner.getDynamicProperty(PLAYER_DP.MAX_CHAKRA) ?? 100);
            const curOwner = Number(owner.getDynamicProperty(PLAYER_DP.CHAKRA) ?? 0);
            owner.setDynamicProperty(PLAYER_DP.CHAKRA, Math.min(maxChakra, curOwner + drained));
        }

        data.ticksLeft -= 1;
        if (data.ticksLeft <= 0) {
            aburameParasiteMap.delete(targetId);
        }
    }
}
