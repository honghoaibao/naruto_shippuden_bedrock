import { MAX_STAT_VALUE, PLAYER_DP } from "./config/constants.js";
import { getRankInfo } from "./rank.js";
import { clamp } from "./utils/helpers.js";
import { getClanChakraCostMultiplier } from "./clans/clan_passives.js";
import { getEquipmentChakraCostMultiplier, getEquipmentMaxChakraMultiplier } from "./items/equipment_system.js";

export function computeMaxChakra(player) {
    const rankIndex = Number(player.getDynamicProperty(PLAYER_DP.RANK_INDEX) ?? 0);
    const rank = getRankInfo(rankIndex);
    const statNin = Number(player.getDynamicProperty(PLAYER_DP.STAT_NIN) ?? 0);
    const clan = String(player.getDynamicProperty(PLAYER_DP.CLAN) ?? "civilian");
    const bijuu = Number(player.getDynamicProperty(PLAYER_DP.TAILED_BEAST) ?? 0);
    const reserved = Number(player.getDynamicProperty(PLAYER_DP.CHAKRA_RESERVED) ?? 0);

    let maxChakra = rank.baseChakra + statNin * 4;
    if (clan === "uzumaki") {
        maxChakra = Math.round(maxChakra * 1.35);
    } else if (clan === "senju") {
        maxChakra = Math.round(maxChakra * 1.20);
    } else if (clan === "hatake") {
        maxChakra = Math.round(maxChakra * 0.90);
    }

    if (bijuu === 9) {
        maxChakra = Math.round(maxChakra * 1.50);
    } else if (bijuu > 0) {
        maxChakra = Math.round(maxChakra * 1.15);
    }

    maxChakra = Math.round(maxChakra * getEquipmentMaxChakraMultiplier(player));
    const usableMax = Math.max(20, maxChakra - Math.max(0, reserved));
    player.setDynamicProperty(PLAYER_DP.MAX_CHAKRA, usableMax);

    const currentChakra = Number(player.getDynamicProperty(PLAYER_DP.CHAKRA) ?? usableMax);
    if (currentChakra > usableMax) {
        player.setDynamicProperty(PLAYER_DP.CHAKRA, usableMax);
    }
    return usableMax;
}

export function allocateStatPoint(player, statKey) {
    const sp = Number(player.getDynamicProperty(PLAYER_DP.SP) ?? 0);
    if (sp <= 0) {
        return { ok: false, reason: "Bạn không còn điểm SP." };
    }
    const currentVal = Number(player.getDynamicProperty(statKey) ?? 0);
    if (currentVal >= MAX_STAT_VALUE) {
        return { ok: false, reason: `Chỉ số đã đạt tối đa (${MAX_STAT_VALUE}).` };
    }

    player.setDynamicProperty(statKey, currentVal + 1);
    player.setDynamicProperty(PLAYER_DP.SP, sp - 1);
    computeMaxChakra(player);
    return { ok: true, value: currentVal + 1 };
}

export function getChakraCostMultiplier(player) {
    const statMed = Number(player.getDynamicProperty(PLAYER_DP.STAT_MED) ?? 0);
    const rankIndex = Number(player.getDynamicProperty(PLAYER_DP.RANK_INDEX) ?? 0);
    const medDiscount = Math.min(0.20, statMed * 0.004);
    const rankDiscount = rankIndex >= 4 ? 0.15 : 0;
    const clanMult = getClanChakraCostMultiplier(player);
    const eqMult = getEquipmentChakraCostMultiplier(player);
    return clamp((1 - medDiscount - rankDiscount) * clanMult * eqMult, 0.40, 1.0);
}

export function getStatBonuses(player) {
    const nin = Number(player.getDynamicProperty(PLAYER_DP.STAT_NIN) ?? 0);
    const tai = Number(player.getDynamicProperty(PLAYER_DP.STAT_TAI) ?? 0);
    const gen = Number(player.getDynamicProperty(PLAYER_DP.STAT_GEN) ?? 0);
    const med = Number(player.getDynamicProperty(PLAYER_DP.STAT_MED) ?? 0);
    return {
        jutsuDmgPct: Math.round(nin * 2),
        ninChakra: nin * 4,
        meleeBonus: Number((tai * 0.2).toFixed(1)),
        genBonusPct: Number((gen * 1.5).toFixed(1)),
        costDiscountPct: Number(Math.min(20, med * 0.4).toFixed(1))
    };
}
