import { PLAYER_DP, RANKS } from "./config/constants.js";
import { checkUchihaSharinganAwakening, getClanQuestXpMultiplier } from "./clans/clan_passives.js";

export function getRankInfo(rankIndex) {
    return RANKS[rankIndex] ?? RANKS[0];
}

export function addNinjaXp(player, amount, isQuest = false) {
    if (!player?.isValid || amount <= 0) {
        return;
    }
    const mult = isQuest ? getClanQuestXpMultiplier(player) : 1.0;
    const gained = Math.max(1, Math.round(amount * mult));
    const oldXp = Number(player.getDynamicProperty(PLAYER_DP.XP) ?? 0);
    const newXp = oldXp + gained;
    player.setDynamicProperty(PLAYER_DP.XP, newXp);

    const oldMilestone = Math.floor(oldXp / 150);
    const newMilestone = Math.floor(newXp / 150);
    if (newMilestone > oldMilestone) {
        const bonusSp = newMilestone - oldMilestone;
        const sp = Number(player.getDynamicProperty(PLAYER_DP.SP) ?? 0);
        player.setDynamicProperty(PLAYER_DP.SP, sp + bonusSp);
        player.sendMessage(`§a[Ninja] §fNhận thêm §e+${bonusSp} SP §ftừ mốc kinh nghiệm!`);
    }
}

export function tryPromoteRank(player) {
    if (!player?.isValid) {
        return { ok: false, reason: "Không hợp lệ." };
    }
    const currentIndex = Number(player.getDynamicProperty(PLAYER_DP.RANK_INDEX) ?? 0);
    if (currentIndex >= RANKS.length - 1) {
        return { ok: false, reason: "Bạn đã đạt cấp bậc cao nhất (Kage)." };
    }

    const nextRank = RANKS[currentIndex + 1];
    const xp = Number(player.getDynamicProperty(PLAYER_DP.XP) ?? 0);
    if (xp < nextRank.xpRequired) {
        return { ok: false, reason: `Cần ${nextRank.xpRequired} XP (hiện có ${xp} XP).` };
    }

    const clan = String(player.getDynamicProperty(PLAYER_DP.CLAN) ?? "civilian");
    const bossKills = Number(player.getDynamicProperty(PLAYER_DP.BOSS_KILLS) ?? 0);
    const examStatus = String(player.getDynamicProperty(PLAYER_DP.EXAM_STATUS) ?? "none");

    if (nextRank.index === 2 && examStatus !== "chunin_ready" && examStatus !== "jonin_ready" && examStatus !== "kage_ready") {
        return { ok: false, reason: "Cần vượt qua Kỳ thi Chunin trước." };
    }
    if (nextRank.index === 3 && examStatus !== "jonin_ready" && examStatus !== "kage_ready") {
        return { ok: false, reason: "Cần hoàn thành Thử thách Jonin trước." };
    }
    if (nextRank.index === 4 && bossKills < 2) {
        return { ok: false, reason: `Cần hạ ít nhất 2 Boss Akatsuki (hiện có ${bossKills}).` };
    }
    if (nextRank.index === 5 && bossKills < 5) {
        return { ok: false, reason: `Cần hạ ít nhất 5 Boss Akatsuki (hiện có ${bossKills}).` };
    }

    player.setDynamicProperty(PLAYER_DP.RANK_INDEX, nextRank.index);
    const extraSp = clan === "civilian" ? 7 : 5;
    const currentSp = Number(player.getDynamicProperty(PLAYER_DP.SP) ?? 0);
    player.setDynamicProperty(PLAYER_DP.SP, currentSp + extraSp);

    // Kiểm tra thức tỉnh Sharingan cho tộc Uchiha khi lên Genin
    checkUchihaSharinganAwakening(player);

    return { ok: true, rank: nextRank, spGained: extraSp };
}
