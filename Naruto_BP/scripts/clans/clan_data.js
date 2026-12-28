import { ELEMENT_DISPLAY_NAMES, PLAYER_DP, PLAYER_TAGS } from "../config/constants.js";
import { getPlayerJsonArray } from "../utils/storage.js";

export const RARITY_META = {
    legendary: { label: "Huyền Thoại", color: "§6" },
    epic: { label: "Sử Thi", color: "§5" },
    rare: { label: "Hiếm", color: "§b" },
    common: { label: "Thường", color: "§f" }
};

export const CLAN_ORDER = [
    "uchiha",
    "senju",
    "uzumaki",
    "hyuga",
    "hatake",
    "kaguya",
    "nara",
    "akimichi",
    "yamanaka",
    "aburame",
    "inuzuka",
    "civilian"
];

// Tổng trọng số chính xác = 100% (4+4+5 + 8+8+8 + 12+12+11+11+11 + 6 = 100)
export const CLANS = {
    uchiha: {
        id: "uchiha",
        name: "Uchiha",
        rarity: "legendary",
        weight: 4,
        preferredElements: ["fire"],
        preferredElementsLabel: "Hỏa Độn",
        uniqueSkills: ["Sharingan (1→3→MS→EMS)", "Amaterasu", "Tsukuyomi", "Susanoo 4 cấp"],
        passive: "Thức tỉnh Sharingan ở Genin hoặc 10 kill; -10% CD Jutsu; +15% dmg Hỏa Độn; được buff trong đêm Huyết Nguyệt.",
        downside: "Dùng Mangekyo/Susanoo tích tụ mỏi mắt (ms_strain), có thể gây mờ mắt nếu chưa có EMS hoặc Y Nhẫn.",
        innateKekkei: []
    },
    senju: {
        id: "senju",
        name: "Senju",
        rarity: "legendary",
        weight: 4,
        preferredElements: ["earth", "water"],
        preferredElementsLabel: "Thổ + Thủy",
        uniqueSkills: ["Thức tỉnh Mộc Độn (Jonin + Thổ & Thủy)"],
        passive: "+20% Max HP (+4 tim khi đạt Jonin), +20% Max Chakra, +25% hồi máu tự nhiên & từ thức ăn.",
        downside: "Giáp/tốc đánh đầu game trung bình; chi phí XP mở chiêu Ảo thuật +20%.",
        innateKekkei: []
    },
    uzumaki: {
        id: "uzumaki",
        name: "Uzumaki",
        rarity: "legendary",
        weight: 5,
        preferredElements: ["wind"],
        preferredElementsLabel: "Phong Độn",
        uniqueSkills: ["Phong Ấn Tỏa (seal_bind)", "Tối đa 4 phân thân"],
        passive: "+35% Max Chakra, hồi Chakra +25%, giảm nhẹ thời gian kiệt sức, thuần phục Vĩ Thú +30%.",
        downside: "Cận chiến thuần trung bình; hao đồ ăn nhanh hơn 10% khi giao tranh.",
        innateKekkei: []
    },
    hyuga: {
        id: "hyuga",
        name: "Hyuga",
        rarity: "epic",
        weight: 8,
        preferredElements: ["wind", "earth"],
        preferredElementsLabel: "Phong / Thổ",
        uniqueSkills: ["Byakugan bẩm sinh", "Nhu Quyền: Bát Quái 64 Chưởng"],
        passive: "Đánh tay không +4 dmg & rút 8 Chakra địch; Byakugan nhìn xuyên Sương Mù/Bão cát & quét quặng/mob 24 block.",
        downside: "Bị khóa khỏi Sharingan/Susanoo; sát thương Jutsu tầm xa -10%.",
        innateKekkei: ["byakugan"]
    },
    hatake: {
        id: "hatake",
        name: "Hatake",
        rarity: "epic",
        weight: 8,
        preferredElements: ["lightning"],
        preferredElementsLabel: "Lôi Độn",
        uniqueSkills: ["Lôi Thiết cường hóa (+20% xuyên giáp)", "Nhẫn Khuyển hỗ trợ rẻ hơn"],
        passive: "-20% chi phí XP & Ryo học mọi Jutsu; +15% dmg vũ khí kiếm/Kunai.",
        downside: "Max Chakra cơ bản -10% (bù bằng Y Thuật & chiến thuật).",
        innateKekkei: []
    },
    kaguya: {
        id: "kaguya",
        name: "Kaguya",
        rarity: "epic",
        weight: 8,
        preferredElements: ["earth"],
        preferredElementsLabel: "Thổ Độn",
        uniqueSkills: ["Vũ Điệu Xương (bone_dance)", "Kiếm Xương"],
        passive: "Giáp xương nội tại -15% dmg cận chiến, giảm 30% dmg rơi, tạo vũ khí xương từ HP/Chakra hoặc xương.",
        downside: "Chiêu xương mạnh tốn nhẹ HP; hiệu quả Ảo thuật -15%.",
        innateKekkei: []
    },
    nara: {
        id: "nara",
        name: "Nara",
        rarity: "rare",
        weight: 12,
        preferredElements: ["earth", "yin"],
        preferredElementsLabel: "Thổ / Âm",
        uniqueSkills: ["Ảnh Chân Tự Thuật (shadow_possession)"],
        passive: "+20% XP nhiệm vụ; đứng bóng tối/dưới tán cây/đêm/Huyết Nguyệt được -15% hao Chakra & +20% trói.",
        downside: "Máu tối đa thấp hơn (-1 tim) và -10% sát thương Thể thuật cận chiến.",
        innateKekkei: []
    },
    akimichi: {
        id: "akimichi",
        name: "Akimichi",
        rarity: "rare",
        weight: 12,
        preferredElements: ["earth", "fire"],
        preferredElementsLabel: "Thổ / Hỏa",
        uniqueSkills: ["Bội Hóa Chi Thuật (expansion_punch)", "Đan Dược 3 Màu"],
        passive: "Đổi thanh Đói lấy dmg cận chiến (lên tới +25%); +2 tim tối đa; thức ăn hồi 1.4x độ no.",
        downside: "Đói nhanh hơn 25% khi dùng chiêu/giao tranh; chậm nhẹ 5% khi Phóng Đại.",
        innateKekkei: []
    },
    yamanaka: {
        id: "yamanaka",
        name: "Yamanaka",
        rarity: "rare",
        weight: 11,
        preferredElements: ["earth", "yin"],
        preferredElementsLabel: "Thổ / Âm",
        uniqueSkills: ["Tâm Chuyển Thân (mind_disturb)"],
        passive: "+25% hiệu quả & kháng Ảo thuật; hỗ trợ đồng đội (+20% hồi máu & aura gần 8 block).",
        downside: "Máu thấp (-1 tim, tối đa 9 tim), yếu khi solo cận chiến.",
        innateKekkei: []
    },
    aburame: {
        id: "aburame",
        name: "Aburame",
        rarity: "rare",
        weight: 11,
        preferredElements: ["wind", "yang"],
        preferredElementsLabel: "Phong / Dương",
        uniqueSkills: ["Bầy Kikaichu (insect_swarm)"],
        passive: "Miễn nhiễm Độc & giảm dmg nhện; đòn đánh 25% ký sinh hút 5 Chakra/giây (3s) về cho chủ.",
        downside: "Nhạy cảm nhẹ với lửa (+15% sát thương cháy/lửa).",
        innateKekkei: []
    },
    inuzuka: {
        id: "inuzuka",
        name: "Inuzuka",
        rarity: "rare",
        weight: 11,
        preferredElements: ["earth", "wind"],
        preferredElementsLabel: "Thổ / Phong",
        uniqueSkills: ["Nha Thông Nha (fang_over_fang)"],
        passive: "Mọi Sói đã thuần hóa (is_tamed) của bạn nhận Strength I, Speed I, Resistance I & +12 HP; chạy nhanh hơn.",
        downside: "Kháng Ảo thuật yếu hơn -10%.",
        innateKekkei: []
    },
    civilian: {
        id: "civilian",
        name: "Dân thường",
        rarity: "common",
        weight: 6,
        preferredElements: [],
        preferredElementsLabel: "Tự chọn khi lên Genin",
        uniqueSkills: ["Mở Bát Môn Độn Giáp sớm (từ Chunin)", "+2 SP mỗi lần thăng Rank"],
        passive: "-15% giá mua tại mọi Shop NPC; tự chọn 1 nguyên tố tùy ý ở Genin; +7 SP/Rank (thay vì +5).",
        downside: "Không có Huyết Kế Giới Hạn bẩm sinh, Max Chakra gốc chuẩn (100).",
        innateKekkei: []
    }
};

export function getClanById(clanId) {
    return CLANS[clanId] ?? CLANS.civilian;
}

export function getClanColoredName(clanId) {
    const clan = getClanById(clanId);
    const meta = RARITY_META[clan.rarity] ?? RARITY_META.common;
    return `${meta.color}${clan.name} §7(${meta.label})`;
}

export function rollRandomClan() {
    const totalWeight = CLAN_ORDER.reduce((sum, id) => sum + CLANS[id].weight, 0);
    let r = Math.random() * totalWeight;
    for (const id of CLAN_ORDER) {
        r -= CLANS[id].weight;
        if (r <= 0) {
            return CLANS[id];
        }
    }
    return CLANS.civilian;
}

export function formatClanSummaryLines(clanId) {
    const clan = getClanById(clanId);
    const meta = RARITY_META[clan.rarity] ?? RARITY_META.common;
    const lines = [
        `${meta.color}§l${clan.name} §r§7[${meta.color}${meta.label} §7- ${clan.weight}%]`,
        `§eNguyên tố ưu tiên: §f${clan.preferredElementsLabel}`,
        `§aNội tại: §f${clan.passive}`,
        `§cĐiểm yếu: §f${clan.downside}`,
        `§dĐộc quyền: §f${clan.uniqueSkills.join(" | ")}`
    ];
    return lines.join("\n");
}

export function getPreferredElementNames(clanId) {
    const clan = getClanById(clanId);
    if (clan.preferredElements.length === 0) {
        return "Tự chọn";
    }
    return clan.preferredElements.map((e) => ELEMENT_DISPLAY_NAMES[e] ?? e).join(", ");
}

/**
 * Gán gia tộc mới cho người chơi (giữ sạch DP khóa cứng theo Master Prompt).
 * Gọi kèm computeMaxChakra() và cleanupClanEffects() ở tầng caller để tránh circular import.
 */
export function applyClanToPlayer(player, clanId) {
    const clan = getClanById(clanId);
    const previousClan = String(player.getDynamicProperty(PLAYER_DP.CLAN) ?? "civilian");

    player.setDynamicProperty(PLAYER_DP.CLAN, clan.id);
    player.addTag(PLAYER_TAGS.CLAN_CHOSEN);

    // Cập nhật Kekkei Genkai đặc trưng của tộc
    let kekkei = getPlayerJsonArray(player, PLAYER_DP.KEKKEI_GENKAI);
    if (clan.id === "hyuga") {
        // Hyuga khóa mắt khác (không Sharingan/Susanoo)
        kekkei = kekkei.filter((k) => k !== "sharingan");
        if (!kekkei.includes("byakugan")) {
            kekkei.push("byakugan");
        }
        player.setDynamicProperty(PLAYER_DP.SHARINGAN_STAGE, 0);
        player.setDynamicProperty(PLAYER_DP.MS_STRAIN, 0);
        player.setDynamicProperty(PLAYER_DP.SUSANOO_STAGE, 0);
        player.setDynamicProperty(PLAYER_DP.SUSANOO_VARIANT, "none");
        player.setDynamicProperty(PLAYER_DP.SUSANOO_HP, 0);
    } else if (previousClan === "hyuga") {
        kekkei = kekkei.filter((k) => k !== "byakugan");
    }

    if (previousClan === "uchiha" && clan.id !== "uchiha") {
        kekkei = kekkei.filter((k) => k !== "sharingan");
        player.setDynamicProperty(PLAYER_DP.SHARINGAN_STAGE, 0);
        player.setDynamicProperty(PLAYER_DP.MS_STRAIN, 0);
        player.setDynamicProperty(PLAYER_DP.SUSANOO_STAGE, 0);
    }

    player.setDynamicProperty(PLAYER_DP.KEKKEI_GENKAI, JSON.stringify(kekkei));

    // Nếu đổi tộc lần đầu và chưa có nguyên tố, chỉ gợi ý (dùng Giấy quỳ kiểm tra khi lên Genin)
    if (clan.id === "uchiha") {
        const rankIndex = Number(player.getDynamicProperty(PLAYER_DP.RANK_INDEX) ?? 0);
        const kills = Number(player.getDynamicProperty(PLAYER_DP.KILLS_TOTAL) ?? 0);
        const stage = Number(player.getDynamicProperty(PLAYER_DP.SHARINGAN_STAGE) ?? 0);
        if (stage === 0 && (rankIndex >= 1 || kills >= 10)) {
            player.setDynamicProperty(PLAYER_DP.SHARINGAN_STAGE, 1);
            if (!kekkei.includes("sharingan")) {
                kekkei.push("sharingan");
                player.setDynamicProperty(PLAYER_DP.KEKKEI_GENKAI, JSON.stringify(kekkei));
            }
        }
    }

    // Hiệu ứng chúc mừng nhẹ
    try {
        if (clan.rarity === "legendary") {
            player.playSound("ui.toast.challenge_complete", { volume: 0.7, pitch: 1.0 });
        } else {
            player.playSound("random.levelup", { volume: 0.7, pitch: clan.rarity === "epic" ? 1.2 : 1.0 });
        }
    } catch {
        // Bỏ qua nếu client không phát được âm thanh
    }

    return clan;
}
