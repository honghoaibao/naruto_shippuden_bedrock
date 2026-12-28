import {
    CommandPermissionLevel,
    ItemStack,
    PlayerPermissionLevel,
    world
} from "@minecraft/server";
import { ActionFormData, ModalFormData } from "@minecraft/server-ui";
import {
    CLAN_DISPLAY_NAMES,
    PERF_MODE_LABELS,
    PLAYER_DP,
    PLAYER_TAGS,
    STARTER_KIT_LABELS,
    WORLD_DP,
    getJutsuDisplayName
} from "./config/constants.js";
import { getRyo } from "./currency.js";
import { addNinjaXp, getRankInfo, tryPromoteRank } from "./rank.js";
import { computeMaxChakra } from "./stats.js";
import { getPlayerSettings, setPlayerSettings } from "./utils/storage.js";
import { parseJsonSafe } from "./utils/helpers.js";
import { cleanupClanEffects } from "./clans/clan_passives.js";
import {
    openClanDetailAndStatsMenu,
    openClanSelectionMenu,
    openClanWikiMenu
} from "./clans/clan_ui.js";
import { openJutsuLibraryMenu } from "./jutsus/jutsu_ui.js";
import { unlockAllJutsusAndElementsForTest } from "./jutsus/jutsu_engine.js";
import { givePhase4TestKit } from "./items/equipment_system.js";

const ADMIN_CMD_STRINGS = new Set(["gamedirectors", "admin", "host", "owner"]);

/**
 * Kiểm tra quyền Admin tương thích đầy đủ @minecraft/server 2.6.0 (không dùng player.isOp() đã bị xóa).
 */
export function isPlayerAdmin(player) {
    if (!player?.isValid) {
        return false;
    }
    if (player.hasTag(PLAYER_TAGS.ADMIN)) {
        return true;
    }
    try {
        const perm = player.playerPermissionLevel;
        if (perm === PlayerPermissionLevel.Operator || perm === 2) {
            return true;
        }
        if (typeof perm === "string" && perm.toLowerCase() === "operator") {
            return true;
        }
    } catch {
        // Tiếp tục kiểm tra commandPermissionLevel
    }
    try {
        const cmdPerm = player.commandPermissionLevel;
        if (typeof cmdPerm === "number" && cmdPerm >= CommandPermissionLevel.GameDirectors) {
            return true;
        }
        if (typeof cmdPerm === "string" && ADMIN_CMD_STRINGS.has(cmdPerm.toLowerCase())) {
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

export function giveItemSafely(player, typeId, amount = 1) {
    if (!player?.isValid) {
        return false;
    }
    const inv = player.getComponent("inventory")?.container;
    if (!inv) {
        return false;
    }
    try {
        const stack = new ItemStack(typeId, amount);
        const leftover = inv.addItem(stack);
        if (leftover && leftover.amount > 0) {
            player.dimension.spawnItem(leftover, player.location);
        }
        return true;
    } catch {
        return false;
    }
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
        giveItemSafely(player, typeId, 1);
    }
}

export async function openNinjaScrollMenu(player) {
    if (!player?.isValid) {
        return;
    }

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
        .button("Kho Nhẫn Thuật & Quick Slots (26 chiêu)")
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
        await openJutsuLibraryMenu(player);
    } else if (res.selection === 1) {
        await openClanDetailAndStatsMenu(player);
    } else if (res.selection === 2) {
        await openClanSelectionMenu(player, false);
    } else if (res.selection === 3) {
        const promo = tryPromoteRank(player);
        if (promo.ok) {
            player.sendMessage(`§a[Thăng Cấp] §fChúc mừng bạn đạt rank §e${promo.rank.name} §f(+${promo.spGained} SP)!`);
        } else {
            player.sendMessage(`§c[Thăng Cấp] §f${promo.reason}`);
        }
    } else if (res.selection === 4) {
        await openPersonalSettingsMenu(player);
    } else if (res.selection === 5) {
        if (!isPlayerAdmin(player)) {
            player.sendMessage("§c[Admin] §fBạn cần quyền Operator (bật trong menu thế giới) hoặc tag 'naruto_admin'.");
            return;
        }
        await openAdminHubMenu(player);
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

    let aimNote = "";
    try {
        const aimAssist = player.getAimAssist?.();
        if (aimAssist && typeof aimAssist.set === "function") {
            if (mobileAimAssist) {
                aimAssist.set({
                    presetId: "minecraft:aim_assist_default",
                    distance: 24,
                    viewAngle: { x: 18, y: 18 }
                });
            } else {
                aimAssist.set(undefined);
            }
        }
    } catch {
        aimNote = " §7(Thiết bị hoặc thế giới chưa hỗ trợ preset Aim Assist.)";
    }

    player.sendMessage(`§a[Cài Đặt] §fĐã lưu cấu hình cá nhân.${aimNote}`);
}

async function openAdminHubMenu(player) {
    const form = new ActionFormData()
        .title("Quản Trị Naruto Shippuden")
        .body("Chọn chức năng quản trị thế giới hoặc công cụ kiểm thử:")
        .button("Thiết Lập Thế Giới (Luật chơi & Hiệu năng)")
        .button("Cấp Đủ Bộ Vật Phẩm (Bí Kíp, Ấn Ký, Ngọc Chakra)")
        .button("Cấp 1 Cuộn Đổi Gia Tộc")
        .button("Cấp Gói Trang Bị Giai Đoạn 4 (Test)")
        .button("Mở Khóa 5 Nguyên Tố & 26 Nhẫn Thuật (Test)")
        .button("Cộng +200 XP Thử Nghiệm")
        .button("Mở Khóa Kỳ Thi Chunin / Jonin (Test)")
        .button("Reset Gia Tộc Bản Thân")
        .button("Quay Lại");

    const res = await form.show(player);
    if (res.canceled || res.selection === 8) {
        if (res.selection === 8) {
            await openNinjaScrollMenu(player);
        }
        return;
    }

    if (res.selection === 0) {
        await openAdminPanelMenu(player);
    } else if (res.selection === 1) {
        giveItemSafely(player, "naruto:ninja_scroll", 1);
        giveItemSafely(player, "naruto:jutsu_caster", 1);
        giveItemSafely(player, "naruto:chakra_focus", 1);
        player.sendMessage("§a[Admin] §fĐã cấp đủ 3 vật phẩm chính.");
    } else if (res.selection === 2) {
        giveItemSafely(player, "naruto:clan_reroll_scroll", 1);
        player.sendMessage("§a[Admin] §fĐã cấp 1 §eCuộn Đổi Gia Tộc§f.");
    } else if (res.selection === 3) {
        givePhase4TestKit(player, giveItemSafely);
        player.sendMessage("§a[Admin] §fĐã cấp gói trang bị thử nghiệm Giai đoạn 4 (Vũ khí, Thất Kiếm, Nhẫn, Giáp, Ramen, Đan Dược).");
    } else if (res.selection === 4) {
        unlockAllJutsusAndElementsForTest(player);
        player.sendMessage("§a[Admin] §fĐã mở khóa đủ 5 Nguyên Tố & toàn bộ 26 Nhẫn Thuật Giai đoạn 5!");
    } else if (res.selection === 5) {
        addNinjaXp(player, 200, true);
        player.sendMessage("§a[Admin] §fĐã cộng 200 XP nhiệm vụ gốc.");
    } else if (res.selection === 6) {
        player.setDynamicProperty(PLAYER_DP.EXAM_STATUS, "jonin_ready");
        player.setDynamicProperty(PLAYER_DP.BOSS_KILLS, Math.max(5, Number(player.getDynamicProperty(PLAYER_DP.BOSS_KILLS) ?? 0)));
        player.sendMessage("§a[Admin] §fĐã mở khóa điều kiện kỳ thi (Chunin/Jonin) và Boss để test thăng cấp.");
    } else if (res.selection === 7) {
        cleanupClanEffects(player);
        player.removeTag(PLAYER_TAGS.CLAN_CHOSEN);
        player.setDynamicProperty(PLAYER_DP.CLAN, "civilian");
        player.setDynamicProperty(PLAYER_DP.SHARINGAN_STAGE, 0);
        player.setDynamicProperty(PLAYER_DP.KEKKEI_GENKAI, "[]");
        computeMaxChakra(player);
        player.sendMessage("§e[Admin] §fĐã reset Gia Tộc! Mở Cuộn Bí Kíp Ninja để chọn lại miễn phí.");
    }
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

    const perfOptions = [PERF_MODE_LABELS.normal, PERF_MODE_LABELS.low_mobile];
    const kitOptions = [STARTER_KIT_LABELS.minimal, STARTER_KIT_LABELS.standard];

    const form = new ModalFormData()
        .title("Thiết Lập Thế Giới")
        .toggle("Cho phép phá hủy block khi dùng Jutsu/Thiên tai", { defaultValue: allowBreak })
        .toggle("Bật sát thương đồng đội (Friendly Fire PvP)", { defaultValue: friendlyFire })
        .toggle("Bắt buộc quay Gacha Gia Tộc", { defaultValue: gachaOnly })
        .toggle("Mỗi Vĩ Thú duy nhất 1 chủ (Unique Bijuu)", { defaultValue: uniqueBijuu })
        .toggle("Cho phép Susanoo Cấp 4 (Toàn Chân Thể)", { defaultValue: susanooPerfect })
        .toggle("Cho phép Uế Thổ Chuyển Sinh (Edo Tensei)", { defaultValue: edoEnabled })
        .toggle("Bật hệ thống 8 Thiên Tai tự nhiên", { defaultValue: disastersEnabled })
        .dropdown("Chế độ hiệu năng hạt", perfOptions, { defaultValueIndex: perfMode === "low_mobile" ? 1 : 0 })
        .dropdown("Gói vật phẩm khởi đầu", kitOptions, { defaultValueIndex: kitMode === "standard" ? 1 : 0 });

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
    player.sendMessage(`§b[Ấn Ký] §fĐã chuyển sang chiêu: §e${getJutsuDisplayName(nextJutsu)}`);
}

export { openClanWikiMenu };
