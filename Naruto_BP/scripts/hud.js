import { DisplaySlotId, ObjectiveSortOrder, world } from "@minecraft/server";
import { CLAN_DISPLAY_NAMES, PLAYER_DP, PLAYER_TAGS, WORLD_DP } from "./config/constants.js";
import { getRyo } from "./currency.js";
import { getRankInfo } from "./rank.js";
import { computeMaxChakra } from "./stats.js";
import { getPlayerSettings } from "./utils/storage.js";
import { makeProgressBar } from "./utils/helpers.js";
import { getNaraDarknessCached } from "./clans/clan_passives.js";

const SIDEBAR_OBJECTIVE_ID = "naruto_hud";
const SIDEBAR_TITLE = "§l§6NARUTO SHIPPUDEN";

let lastSidebarSignature = "";

export function ensureHudSidebar() {
    let objective = world.scoreboard.getObjective(SIDEBAR_OBJECTIVE_ID);
    if (!objective) {
        objective = world.scoreboard.addObjective(SIDEBAR_OBJECTIVE_ID, SIDEBAR_TITLE);
    }
    world.scoreboard.setObjectiveAtDisplaySlot(DisplaySlotId.Sidebar, {
        objective,
        sortOrder: ObjectiveSortOrder.Descending
    });
    return objective;
}

export function updatePlayerActionBar(player) {
    if (!player?.isValid) {
        return;
    }
    const maxChakra = computeMaxChakra(player);
    const chakra = Math.round(Number(player.getDynamicProperty(PLAYER_DP.CHAKRA) ?? maxChakra));
    const bar = makeProgressBar(chakra, maxChakra, 10);
    // Chỉ hiển thị duy nhất thanh Chakra ở trên thanh máu và thanh đói
    player.onScreenDisplay.setActionBar(`§bChakra: [${bar}] ${chakra}/${maxChakra}`);
}

function buildSoloSidebarEntries(player, currentTick) {
    const rankIndex = Number(player.getDynamicProperty(PLAYER_DP.RANK_INDEX) ?? 0);
    const rank = getRankInfo(rankIndex);
    const clanId = String(player.getDynamicProperty(PLAYER_DP.CLAN) ?? "civilian");
    const clanName = CLAN_DISPLAY_NAMES[clanId] ?? clanId;
    const clanBadge = player.hasTag(PLAYER_TAGS.CLAN_CHOSEN) ? clanName : `${clanName} §c[!]`;
    const ryo = getRyo(player);
    const equippedJutsu = String(player.getDynamicProperty(PLAYER_DP.EQUIPPED_JUTSU) ?? "naruto:shunshin");
    const shortJutsu = equippedJutsu.replace("naruto:", "");
    const settings = getPlayerSettings(player);

    const lines = [
        `§eCấp bậc: §f${rank.name}`,
        `§eGia tộc: §f${clanBadge}`,
        `§6Ryo: §f${ryo}`,
        `§aChiêu: §f${shortJutsu}`
    ];

    if (clanId === "nara" && getNaraDarknessCached(player.id)) {
        lines.push("§8Bóng tối: §aBật (-15%)");
    }

    const sharinganStage = Number(player.getDynamicProperty(PLAYER_DP.SHARINGAN_STAGE) ?? 0);
    if (clanId === "uchiha" && sharinganStage > 0) {
        lines.push(`§cSharingan: §fCấp ${sharinganStage}`);
    }

    if (settings.showHudDetail) {
        const xp = Number(player.getDynamicProperty(PLAYER_DP.XP) ?? 0);
        const sp = Number(player.getDynamicProperty(PLAYER_DP.SP) ?? 0);
        lines.push(`§dXP: §f${xp}`);
        lines.push(`§dSP: §f${sp}`);
    }

    const susanooStage = Number(player.getDynamicProperty(PLAYER_DP.SUSANOO_STAGE) ?? 0);
    const susanooHp = Math.round(Number(player.getDynamicProperty(PLAYER_DP.SUSANOO_HP) ?? 0));
    if (susanooStage > 0) {
        lines.push(`§5Susanoo: §fC${susanooStage} (${susanooHp})`);
    }

    const edoActive = String(player.getDynamicProperty(PLAYER_DP.EDO_ACTIVE_ID) ?? "");
    if (edoActive.length > 0) {
        lines.push("§7Edo: §fHoạt động");
    }

    const bijuu = Number(player.getDynamicProperty(PLAYER_DP.TAILED_BEAST) ?? 0);
    const bijuuStage = Number(player.getDynamicProperty(PLAYER_DP.BIJUU_STAGE) ?? 0);
    if (bijuu > 0 && bijuuStage > 0) {
        lines.push(`§6Vĩ Thú ${bijuu}: §fC${bijuuStage}`);
    }

    const activeDisaster = String(world.getDynamicProperty(WORLD_DP.ACTIVE_DISASTER) ?? "none");
    const endTick = Number(world.getDynamicProperty(WORLD_DP.DISASTER_END_TICK) ?? 0);
    if (activeDisaster !== "none" && endTick > currentTick) {
        const secLeft = Math.max(1, Math.ceil((endTick - currentTick) / 20));
        lines.push(`§cThiên tai: §f${activeDisaster} ${secLeft}s`);
    }

    const coldLevel = Math.round(Number(player.getDynamicProperty(PLAYER_DP.COLD_LEVEL) ?? 0));
    if (coldLevel > 0) {
        lines.push(`§bLạnh: §f${coldLevel}%`);
    }

    const maxLines = lines.slice(0, 15);
    return maxLines.map((text, idx) => ({
        text,
        score: maxLines.length - idx
    }));
}

function buildMultiplayerSidebarEntries(players, currentTick) {
    const entries = [];
    const activeDisaster = String(world.getDynamicProperty(WORLD_DP.ACTIVE_DISASTER) ?? "none");
    const endTick = Number(world.getDynamicProperty(WORLD_DP.DISASTER_END_TICK) ?? 0);

    if (activeDisaster !== "none" && endTick > currentTick) {
        const secLeft = Math.max(1, Math.ceil((endTick - currentTick) / 20));
        entries.push({
            text: `§cThiên tai: §f${activeDisaster} (${secLeft}s)`,
            score: 999999
        });
    }

    const sortedPlayers = [...players].slice(0, 14).map((p) => {
        const rankIndex = Number(p.getDynamicProperty(PLAYER_DP.RANK_INDEX) ?? 0);
        const rank = getRankInfo(rankIndex);
        const ryo = getRyo(p);
        return {
            text: `§f${p.name} §7[§e${rank.name}§7]`,
            score: ryo
        };
    });

    entries.push(...sortedPlayers);
    return entries;
}

export function updateSidebarHud(players, currentTick) {
    const validPlayers = players.filter((p) => p?.isValid);
    if (validPlayers.length === 0) {
        return;
    }

    const entries = validPlayers.length === 1
        ? buildSoloSidebarEntries(validPlayers[0], currentTick)
        : buildMultiplayerSidebarEntries(validPlayers, currentTick);

    const signature = entries.map((e) => `${e.text}=${e.score}`).join("|");
    if (signature === lastSidebarSignature) {
        return;
    }
    lastSidebarSignature = signature;

    const objective = ensureHudSidebar();
    const desiredMap = new Map(entries.map((e) => [e.text, e.score]));

    for (const participant of objective.getParticipants()) {
        const name = participant.displayName;
        if (!desiredMap.has(name)) {
            try {
                objective.removeParticipant(participant);
            } catch {
                // Bỏ qua nếu participant không còn tồn tại
            }
        }
    }

    for (const [text, score] of desiredMap.entries()) {
        objective.setScore(text, score);
    }
}

export function resetSidebarCache() {
    lastSidebarSignature = "";
}
