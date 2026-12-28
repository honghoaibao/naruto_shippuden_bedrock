import { world } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import {
    ELEMENT_DISPLAY_NAMES,
    PLAYER_DP,
    PLAYER_TAGS,
    VILLAGE_DISPLAY_NAMES,
    WORLD_DP
} from "../config/constants.js";
import { getRyo } from "../currency.js";
import { getRankInfo } from "../rank.js";
import { allocateStatPoint, computeMaxChakra, getStatBonuses } from "../stats.js";
import { getPlayerJsonArray } from "../utils/storage.js";
import {
    CLAN_ORDER,
    CLANS,
    RARITY_META,
    applyClanToPlayer,
    formatClanSummaryLines,
    getClanById,
    getClanColoredName,
    rollRandomClan
} from "./clan_data.js";
import {
    cleanupClanEffects,
    getEffectivePlayerMaxHp,
    isPlayerInDarknessOrShade
} from "./clan_passives.js";

function findRerollScrollSlot(container) {
    if (!container) {
        return -1;
    }
    for (let i = 0; i < container.size; i++) {
        const item = container.getItem(i);
        if (item?.typeId === "naruto:clan_reroll_scroll") {
            return i;
        }
    }
    return -1;
}

function consumeOneRerollScroll(player) {
    const inv = player.getComponent("inventory")?.container;
    const slot = findRerollScrollSlot(inv);
    if (slot < 0) {
        return false;
    }
    const item = inv.getItem(slot);
    if (!item) {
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

function finalizeClanAssignment(player, clanId, usedScroll = false) {
    if (usedScroll && !consumeOneRerollScroll(player)) {
        player.sendMessage("§c[Gia Tộc] §fKhông tìm thấy Cuộn Đổi Gia Tộc trong túi đồ.");
        return;
    }
    cleanupClanEffects(player);
    const clan = applyClanToPlayer(player, clanId);
    const newMaxChakra = computeMaxChakra(player);
    const curChakra = Number(player.getDynamicProperty(PLAYER_DP.CHAKRA) ?? 0);
    if (curChakra < newMaxChakra) {
        player.setDynamicProperty(PLAYER_DP.CHAKRA, newMaxChakra);
    }
    const meta = RARITY_META[clan.rarity] ?? RARITY_META.common;
    player.sendMessage(
        `§a[Gia Tộc] §fBạn đã gia nhập tộc ${meta.color}§l${clan.name} §r§7(${meta.label} - ${clan.weight}%)§f!\n` +
        `§eNội tại: §f${clan.passive}`
    );
}

/**
 * Menu chính Chọn / Quay Gacha 12 Gia Tộc.
 * Tuân thủ thiết lập WORLD_DP.GACHA_CLAN_ONLY.
 */
export async function openClanSelectionMenu(player, bypassCost = false) {
    if (!player?.isValid) {
        return;
    }
    const alreadyChosen = player.hasTag(PLAYER_TAGS.CLAN_CHOSEN);
    const gachaOnly = Boolean(world.getDynamicProperty(WORLD_DP.GACHA_CLAN_ONLY));
    const inv = player.getComponent("inventory")?.container;
    const hasScroll = findRerollScrollSlot(inv) >= 0;

    if (alreadyChosen && !bypassCost && !hasScroll) {
        const currentClan = getClanById(String(player.getDynamicProperty(PLAYER_DP.CLAN) ?? "civilian"));
        const form = new ActionFormData()
            .title("Đổi Gia Tộc")
            .body(
                `Bạn đang thuộc tộc ${getClanColoredName(currentClan.id)}.\n\n` +
                `§eCần §fCuộn Đổi Gia Tộc (naruto:clan_reroll_scroll) §eđể quay hoặc đổi tộc mới.\n` +
                `§7(Cuộn Đổi Gia Tộc sẽ có tại Chợ Đen / Giai đoạn 4, hoặc dùng /scriptevent naruto:clan_reset khi test.)`
            )
            .button("Xem Chi Tiết 12 Gia Tộc")
            .button("Đóng");
        const res = await form.show(player);
        if (!res.canceled && res.selection === 0) {
            await openClanWikiMenu(player);
        }
        return;
    }

    const useScroll = alreadyChosen && !bypassCost && hasScroll;
    const modeNote = gachaOnly
        ? "§c[Chế độ Server] Bắt buộc quay ngẫu nhiên Gacha."
        : "§aBạn có thể Tự Chọn trực tiếp hoặc Quay Ngẫu Nhiên Gacha!";
    const costNote = useScroll
        ? "\n§6Lưu ý: Đổi tộc sẽ tiêu hao 1 Cuộn Đổi Gia Tộc."
        : "\n§bLần đầu gia nhập: MIỄN PHÍ.";

    const form = new ActionFormData()
        .title("Thức Tỉnh Gia Tộc")
        .body(
            `Chọn xuất thân Shinobi của bạn:\n${modeNote}${costNote}\n\n` +
            `§6Huyền Thoại (13%): §fUchiha 4% | Senju 4% | Uzumaki 5%\n` +
            `§5Sử Thi (24%): §fHyuga 8% | Hatake 8% | Kaguya 8%\n` +
            `§bHiếm (57%): §fNara 12% | Akimichi 12% | Yamanaka 11% | Aburame 11% | Inuzuka 11%\n` +
            `§fThường (6%): §fDân thường 6%`
        )
        .button("Quay Ngẫu Nhiên (Gacha)");

    if (!gachaOnly) {
        form.button("Tự Chọn 1 Trong 12 Gia Tộc");
    }
    form.button("Xem Bách Khoa 12 Gia Tộc");

    const res = await form.show(player);
    if (res.canceled) {
        return;
    }

    if (res.selection === 0) {
        const rolled = rollRandomClan();
        finalizeClanAssignment(player, rolled.id, useScroll);
        return;
    }

    if (!gachaOnly && res.selection === 1) {
        await openPickClanListMenu(player, useScroll);
        return;
    }

    await openClanWikiMenu(player);
}

async function openPickClanListMenu(player, useScroll) {
    const form = new ActionFormData()
        .title("Tự Chọn Gia Tộc")
        .body("Chọn 1 trong 12 Gia Tộc để xem chi tiết & xác nhận:");

    for (const id of CLAN_ORDER) {
        const c = CLANS[id];
        const meta = RARITY_META[c.rarity] ?? RARITY_META.common;
        form.button(`${meta.color}${c.name} §7(${meta.label} - ${c.preferredElementsLabel})`);
    }
    form.button("Quay lại");

    const res = await form.show(player);
    if (res.canceled || res.selection === CLAN_ORDER.length) {
        return;
    }

    const pickedId = CLAN_ORDER[res.selection];
    const confirmForm = new ActionFormData()
        .title(`Xác Nhận: ${CLANS[pickedId].name}`)
        .body(formatClanSummaryLines(pickedId) + (useScroll ? "\n\n§6Sẽ tiêu hao 1 Cuộn Đổi Gia Tộc." : ""))
        .button(`Gia nhập tộc ${CLANS[pickedId].name}`)
        .button("Chọn tộc khác");

    const confirmRes = await confirmForm.show(player);
    if (confirmRes.canceled) {
        return;
    }
    if (confirmRes.selection === 0) {
        finalizeClanAssignment(player, pickedId, useScroll);
    } else {
        await openPickClanListMenu(player, useScroll);
    }
}

export async function openClanWikiMenu(player) {
    const form = new ActionFormData()
        .title("Bách Khoa 12 Gia Tộc")
        .body("Chọn gia tộc để xem nội tại, điểm yếu và tỉ lệ Gacha:");

    for (const id of CLAN_ORDER) {
        const c = CLANS[id];
        const meta = RARITY_META[c.rarity] ?? RARITY_META.common;
        form.button(`${meta.color}${c.name} §7(${c.weight}%)`);
    }

    const res = await form.show(player);
    if (res.canceled) {
        return;
    }

    const selectedId = CLAN_ORDER[res.selection];
    const detail = new ActionFormData()
        .title(`Tộc ${CLANS[selectedId].name}`)
        .body(formatClanSummaryLines(selectedId))
        .button("Quay lại danh sách")
        .button("Đóng");

    const detailRes = await detail.show(player);
    if (!detailRes.canceled && detailRes.selection === 0) {
        await openClanWikiMenu(player);
    }
}

export async function openVillageSelectionMenu(player) {
    const villageIds = Object.keys(VILLAGE_DISPLAY_NAMES);
    const current = String(player.getDynamicProperty(PLAYER_DP.VILLAGE) ?? "leaf");
    const form = new ActionFormData()
        .title("Chọn Làng Shinobi")
        .body(`Làng hiện tại: §e${VILLAGE_DISPLAY_NAMES[current] ?? current}`);

    for (const vid of villageIds) {
        form.button(VILLAGE_DISPLAY_NAMES[vid]);
    }

    const res = await form.show(player);
    if (res.canceled) {
        return;
    }
    const chosen = villageIds[res.selection];
    player.setDynamicProperty(PLAYER_DP.VILLAGE, chosen);
    player.sendMessage(`§a[Làng] §fBạn đã chuyển về §e${VILLAGE_DISPLAY_NAMES[chosen]}§f.`);
}

/**
 * UI Hồ Sơ Ninja, Chi Tiết Gia Tộc & Cộng Điểm Tiềm Năng (SP).
 */
export async function openClanDetailAndStatsMenu(player) {
    if (!player?.isValid) {
        return;
    }
    const clanId = String(player.getDynamicProperty(PLAYER_DP.CLAN) ?? "civilian");
    const villageId = String(player.getDynamicProperty(PLAYER_DP.VILLAGE) ?? "leaf");
    const rankIndex = Number(player.getDynamicProperty(PLAYER_DP.RANK_INDEX) ?? 0);
    const rank = getRankInfo(rankIndex);
    const xp = Number(player.getDynamicProperty(PLAYER_DP.XP) ?? 0);
    const sp = Number(player.getDynamicProperty(PLAYER_DP.SP) ?? 0);
    const ryo = getRyo(player);
    const kills = Number(player.getDynamicProperty(PLAYER_DP.KILLS_TOTAL) ?? 0);
    const bossKills = Number(player.getDynamicProperty(PLAYER_DP.BOSS_KILLS) ?? 0);
    const maxChakra = computeMaxChakra(player);
    const chakra = Math.round(Number(player.getDynamicProperty(PLAYER_DP.CHAKRA) ?? maxChakra));
    const maxHp = getEffectivePlayerMaxHp(player);
    const elements = getPlayerJsonArray(player, PLAYER_DP.ELEMENTS);
    const elemText = elements.length > 0
        ? elements.map((e) => ELEMENT_DISPLAY_NAMES[e] ?? e).join(", ")
        : "Chưa kiểm tra (dùng Giấy quỳ khi lên Genin)";
    const kekkei = getPlayerJsonArray(player, PLAYER_DP.KEKKEI_GENKAI);
    const kekkeiText = kekkei.length > 0 ? kekkei.join(", ") : "Chưa có";
    const sharinganStage = Number(player.getDynamicProperty(PLAYER_DP.SHARINGAN_STAGE) ?? 0);

    const nin = Number(player.getDynamicProperty(PLAYER_DP.STAT_NIN) ?? 0);
    const tai = Number(player.getDynamicProperty(PLAYER_DP.STAT_TAI) ?? 0);
    const gen = Number(player.getDynamicProperty(PLAYER_DP.STAT_GEN) ?? 0);
    const med = Number(player.getDynamicProperty(PLAYER_DP.STAT_MED) ?? 0);
    const bonuses = getStatBonuses(player);

    let extraClanLine = "";
    if (clanId === "nara") {
        const dark = isPlayerInDarknessOrShade(player);
        extraClanLine = `\n§8Bóng tối Nara: ${dark.active ? `§aĐang kích hoạt (${dark.reason})` : "§7Chưa kích hoạt"}`;
    } else if (clanId === "uchiha" && sharinganStage > 0) {
        extraClanLine = `\n§cSharingan: §fCấp ${sharinganStage}`;
    }

    const body =
        `§eRank: §f${rank.name} §7| §eLàng: §f${VILLAGE_DISPLAY_NAMES[villageId] ?? villageId}\n` +
        `§bChakra: §f${chakra}/${maxChakra} §7| §cHP tối đa: §f${maxHp} (${Math.round(maxHp / 2)} tim)\n` +
        `§6Ryo: §f${ryo} §7| §aXP: §f${xp} §7| §dSP: §f${sp}\n` +
        `§7Hạ gục: §f${kills} §7| Boss Akatsuki: §f${bossKills}\n` +
        `§eNguyên tố: §f${elemText}\n` +
        `§5Huyết kế: §f${kekkeiText}${extraClanLine}\n\n` +
        formatClanSummaryLines(clanId) + "\n\n" +
        `§bNhẫn Thuật: §f${nin}/50 (+${bonuses.jutsuDmgPct}% dmg, +${bonuses.ninChakra} Chakra)\n` +
        `§cThể Thuật: §f${tai}/50 (+${bonuses.meleeBonus} dmg tay)\n` +
        `§dẢo Thuật: §f${gen}/50 (+${bonuses.genBonusPct}% hiệu quả)\n` +
        `§aY Thuật: §f${med}/50 (-${bonuses.costDiscountPct}% hao Chakra)`;

    const form = new ActionFormData()
        .title("Hồ Sơ & Cộng Chỉ Số")
        .body(body)
        .button(`+1 Nhẫn Thuật (${nin}/50)`)
        .button(`+1 Thể Thuật (${tai}/50)`)
        .button(`+1 Ảo Thuật (${gen}/50)`)
        .button(`+1 Y Thuật (${med}/50)`)
        .button(player.hasTag(PLAYER_TAGS.CLAN_CHOSEN) ? "Đổi Gia Tộc (Cần Cuộn Đổi)" : "§aChọn / Quay Gia Tộc [MỚI]")
        .button("Chọn Làng Shinobi")
        .button("Xem Bách Khoa 12 Gia Tộc");

    const res = await form.show(player);
    if (res.canceled) {
        return;
    }

    if (res.selection >= 0 && res.selection <= 3) {
        const keys = [PLAYER_DP.STAT_NIN, PLAYER_DP.STAT_TAI, PLAYER_DP.STAT_GEN, PLAYER_DP.STAT_MED];
        const result = allocateStatPoint(player, keys[res.selection]);
        if (result.ok) {
            player.sendMessage(`§a[Chỉ Số] §fĐã tăng lên §e${result.value}/50§f.`);
        } else {
            player.sendMessage(`§c[Chỉ Số] §f${result.reason}`);
        }
        await openClanDetailAndStatsMenu(player);
    } else if (res.selection === 4) {
        await openClanSelectionMenu(player, false);
    } else if (res.selection === 5) {
        await openVillageSelectionMenu(player);
    } else if (res.selection === 6) {
        await openClanWikiMenu(player);
    }
}
