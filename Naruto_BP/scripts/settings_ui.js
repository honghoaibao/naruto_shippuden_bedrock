import { world } from "@minecraft/server";
import { ActionFormData, ModalFormData } from "@minecraft/server-ui";
import { CLAN_DISPLAY_NAMES, PLAYER_DP, PLAYER_TAGS, WORLD_DP } from "./config/constants.js";
import { getRyo } from "./currency.js";
import { getRankInfo, tryPromoteRank } from "./rank.js";
import { computeMaxChakra } from "./stats.js";
import { getPlayerSettings, setPlayerSettings } from "./utils/storage.js";
import { parseJsonSafe } from "./utils/helpers.js";
import {
    openClanDetailAndStatsMenu,
    openClanSelectionMenu,
    openClanWikiMenu
} from "./clans/clan_ui.js";

export function isPlayerAdmin(player) {
    if (!player?.isValid) {
        return false;
    }
    if (player.hasTag(PLAYER_TAGS.ADMIN)) {
        return true;
    }
    try {
        if (typeof player.isOp === "function" && player.isOp()) {
            return true;
        }
    } catch {
        // Fallback cho Bedrock 26.10 nếu đổi permission API
    }
    try {
        if (typeof player.commandPermissionLevel === "number" && player.commandPermissionLevel >= 1) {
            return true;
        }
        if (typeof player.playerPermissionLevel === "number" && player.playerPermissionLevel >= 2) {
            return true;
        }
    } catch {
        return false;
    }
    return false;
}

function inventoryHasItem(container, typeId) {
    for (let i = 0; i < container.size; i++) {
        const slotItem = container.getItem(i);
        if (slotItem?.typeId === typeId) {
            return true;
        }
    }
    return false;
}

export function giveStarterItems(player, skipIfPresent = true) {
    if (!player?.isValid) {
        return;
    }
    const mode = String(world.getDynamicProperty(WORLD_DP.STARTER_KIT_MODE) ?? "minimal");
    const inv = player.getComponent("inventory")?.container;
    if (!inv) {
        return;
    }

    const itemsToGive = ["naruto:ninja_scroll", "naruto:jutsu_caster"];
    if (mode === "standard") {
        itemsToGive.push("naruto:chakra_focus");
    }

    for (const typeId of itemsToGive) {
        if (skipIfPresent && inventoryHasItem(inv, typeId)) {
            continue;
        }
        player.runCommand(`give @s ${typeId} 1`);
    }
}

export async function openNinjaScrollMenu(player) {
    if (!player?.isValid) {
        return;
    }

    // Lần đầu mở Cuộn Bí Kíp nếu chưa chọn/quay Gia Tộc -> mở thẳng màn hình chọn tộc
    if (!player.hasTag(PLAYER_TAGS.CLAN_CHOSEN)) {
        await openClanSelectionMenu(player, false);
        if (!player.hasTag(PLAYER_TAGS.CLAN_CHOSEN)) {
            return;
        }
    }

    const rankIndex = Number(player.getDynamicProperty(PLAYER_DP.RANK_INDEX) ?? 0);
    const rank = getRankInfo(rankIndex);
    const clanId = String(player.getDynamicProperty(PLAYER_DP.CLAN) ?? "civilian");
    const clanName = CLAN_DISPLAY_NAMES[clanId] ?? clanId;
    const xp = Number(player.getDynamicProperty(PLAYER_DP.XP) ?? 0);
    const sp = Number(player.getDynamicProperty(PLAYER_DP.SP) ?? 0);
    const ryo = getRyo(player);
    const chakra = Math.round(Number(player.getDynamicProperty(PLAYER_DP.CHAKRA) ?? 0));
    const maxChakra = computeMaxChakra(player);

    const form = new ActionFormData()
        .title("Cuộn Bí Kíp Ninja")
        .body(
            `§eCấp bậc: §f${rank.name} §7| §eTộc: §f${clanName}\n` +
            `§bChakra: §f${chakra}/${maxChakra} §7| §6Ryo: §f${ryo}\n` +
            `§aXP: §f${xp} §7| §dĐiểm SP khả dụng: §f${sp}`
        )
        .button("Hồ Sơ Gia Tộc & Cộng Chỉ Số (SP)")
        .button("Quay / Đổi Gia Tộc & Bách Khoa 12 Tộc")
        .button("Thăng Cấp Ninja (Rank)")
        .button("Cài Đặt Cá Nhân & Aim Assist")
        .button("Bảng Điều Khiển Admin (World)");

    const res = await form.show(player);
    if (res.canceled) {
        return;
    }

    if (res.selection === 0) {
        await openClanDetailAndStatsMenu(player);
    } else if (res.selection === 1) {
        await openClanSelectionMenu(player, false);
    } else if (res.selection === 2) {
        const promo = tryPromoteRank(player);
        if (promo.ok) {
            player.sendMessage(`§a[Thăng Cấp] §fChúc mừng bạn đạt rank §e${promo.rank.name} §f(+${promo.spGained} SP)!`);
        } else {
            player.sendMessage(`§c[Thăng Cấp] §f${promo.reason}`);
        }
    } else if (res.selection === 3) {
        await openPersonalSettingsMenu(player);
    } else if (res.selection === 4) {
        if (!isPlayerAdmin(player)) {
            player.sendMessage("§c[Admin] §fBạn cần quyền Operator hoặc tag 'naruto_admin' để mở bảng này.");
            return;
        }
        await openAdminPanelMenu(player);
    }
}

async function openPersonalSettingsMenu(player) {
    const settings = getPlayerSettings(player);
    const form = new ModalFormData()
        .title("Cài Đặt Cá Nhân")
        .toggle("Hiển thị XP / SP trên bảng bên phải", { defaultValue: Boolean(settings.showHudDetail) })
        .toggle("Tự động kích hoạt Thế Thân khi bị đánh nặng", { defaultValue: Boolean(settings.autoSubstitute) })
        .toggle("Tự bật khiên bảo vệ Susanoo khi có nguy hiểm", { defaultValue: Boolean(settings.susanooAutoShield) })
        .toggle("Hỗ trợ ngắm cảm ứng nhẹ (Mobile Aim Assist)", { defaultValue: Boolean(settings.mobileAimAssist) });

    const res = await form.show(player);
    if (res.canceled || !res.formValues) {
        return;
    }

    const [showHudDetail, autoSubstitute, susanooAutoShield, mobileAimAssist] = res.formValues;
    setPlayerSettings(player, {
        showHudDetail: Boolean(showHudDetail),
        autoSubstitute: Boolean(autoSubstitute),
        susanooAutoShield: Boolean(susanooAutoShield),
        mobileAimAssist: Boolean(mobileAimAssist)
    });

    try {
        const aimAssist = player.getAimAssist?.();
        if (aimAssist) {
            if (mobileAimAssist) {
                aimAssist.setAimAssist?.({ angle: 18, distance: 24 });
            } else {
                aimAssist.clearAimAssist?.();
            }
        }
    } catch {
        // Bỏ qua nếu thiết bị không hỗ trợ aim assist
    }

    player.sendMessage("§a[Cài Đặt] §fĐã lưu cấu hình cá nhân.");
}

async function openAdminPanelMenu(player) {
    const allowBreak = Boolean(world.getDynamicProperty(WORLD_DP.ALLOW_BLOCK_DESTRUCTION));
    const friendlyFire = Boolean(world.getDynamicProperty(WORLD_DP.FRIENDLY_FIRE));
    const gachaOnly = Boolean(world.getDynamicProperty(WORLD_DP.GACHA_CLAN_ONLY));
    const uniqueBijuu = Boolean(world.getDynamicProperty(WORLD_DP.UNIQUE_BIJUU));
    const susanooPerfect = Boolean(world.getDynamicProperty(WORLD_DP.SUSANOO_PERFECT_ENABLED));
    const edoEnabled = Boolean(world.getDynamicProperty(WORLD_DP.EDO_ENABLED));
    const disastersEnabled = Boolean(world.getDynamicProperty(WORLD_DP.DISASTERS_ENABLED));
    const perfMode = String(world.getDynamicProperty(WORLD_DP.PERF_MODE) ?? "normal");
    const kitMode = String(world.getDynamicProperty(WORLD_DP.STARTER_KIT_MODE) ?? "minimal");

    const form = new ModalFormData()
        .title("Bảng Điều Khiển Admin")
        .toggle("Cho phép phá hủy block khi dùng Jutsu/Thiên tai", { defaultValue: allowBreak })
        .toggle("Bật sát thương đồng đội (Friendly Fire PvP)", { defaultValue: friendlyFire })
        .toggle("Bắt buộc quay Gacha Gia Tộc", { defaultValue: gachaOnly })
        .toggle("Mỗi Vĩ Thú duy nhất 1 chủ (Unique Bijuu)", { defaultValue: uniqueBijuu })
        .toggle("Cho phép Susanoo Cấp 4 (Toàn Chân Thể)", { defaultValue: susanooPerfect })
        .toggle("Cho phép Uế Thổ Chuyển Sinh (Edo Tensei)", { defaultValue: edoEnabled })
        .toggle("Bật hệ thống 8 Thiên Tai tự nhiên", { defaultValue: disastersEnabled })
        .dropdown("Chế độ hiệu năng hạt", ["normal", "low_mobile"], { defaultValueIndex: perfMode === "low_mobile" ? 1 : 0 })
        .dropdown("Gói vật phẩm khởi đầu", ["minimal", "standard"], { defaultValueIndex: kitMode === "standard" ? 1 : 0 });

    const res = await form.show(player);
    if (res.canceled || !res.formValues) {
        return;
    }

    const [
        nextBreak,
        nextFf,
        nextGacha,
        nextUniqueBijuu,
        nextSusanoo4,
        nextEdo,
        nextDisasters,
        perfIdx,
        kitIdx
    ] = res.formValues;

    world.setDynamicProperty(WORLD_DP.ALLOW_BLOCK_DESTRUCTION, Boolean(nextBreak));
    world.setDynamicProperty(WORLD_DP.FRIENDLY_FIRE, Boolean(nextFf));
    world.setDynamicProperty(WORLD_DP.GACHA_CLAN_ONLY, Boolean(nextGacha));
    world.setDynamicProperty(WORLD_DP.UNIQUE_BIJUU, Boolean(nextUniqueBijuu));
    world.setDynamicProperty(WORLD_DP.SUSANOO_PERFECT_ENABLED, Boolean(nextSusanoo4));
    world.setDynamicProperty(WORLD_DP.EDO_ENABLED, Boolean(nextEdo));
    world.setDynamicProperty(WORLD_DP.DISASTERS_ENABLED, Boolean(nextDisasters));
    world.setDynamicProperty(WORLD_DP.PERF_MODE, perfIdx === 1 ? "low_mobile" : "normal");
    world.setDynamicProperty(WORLD_DP.STARTER_KIT_MODE, kitIdx === 1 ? "standard" : "minimal");

    player.sendMessage("§a[Admin] §fĐã cập nhật thiết lập thế giới Naruto Shippuden.");
}

export function cycleQuickSlot(player) {
    if (!player?.isValid) {
        return;
    }
    const rawSlots = parseJsonSafe(player.getDynamicProperty(PLAYER_DP.QUICK_SLOTS), []);
    const validSlots = Array.isArray(rawSlots) ? rawSlots.filter((id) => typeof id === "string" && id.length > 0) : [];
    if (validSlots.length === 0) {
        player.sendMessage("§e[Ấn Ký] §fChưa có chiêu nào trong Quick Slots.");
        return;
    }

    const currentJutsu = String(player.getDynamicProperty(PLAYER_DP.EQUIPPED_JUTSU) ?? "");
    const idx = validSlots.indexOf(currentJutsu);
    const nextJutsu = validSlots[(idx + 1) % validSlots.length];
    player.setDynamicProperty(PLAYER_DP.EQUIPPED_JUTSU, nextJutsu);
    player.sendMessage(`§b[Ấn Ký] §fĐã chuyển sang chiêu: §e${nextJutsu}`);
}

export { openClanWikiMenu };
