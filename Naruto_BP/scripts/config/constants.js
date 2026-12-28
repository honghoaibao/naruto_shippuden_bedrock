export const NAMESPACE = "naruto";

export const PLAYER_DP = {
    INITIALIZED: "naruto:initialized",
    CHAKRA: "naruto:chakra",
    MAX_CHAKRA: "naruto:max_chakra",
    CHAKRA_RESERVED: "naruto:chakra_reserved",
    XP: "naruto:xp",
    RANK_INDEX: "naruto:rank_index",
    SP: "naruto:sp",
    RYO: "naruto:ryo",
    KILLS_TOTAL: "naruto:kills_total",
    BOSS_KILLS: "naruto:boss_kills",

    STAT_NIN: "naruto:stat_nin",
    STAT_TAI: "naruto:stat_tai",
    STAT_GEN: "naruto:stat_gen",
    STAT_MED: "naruto:stat_med",

    CLAN: "naruto:clan",
    VILLAGE: "naruto:village",
    ELEMENTS: "naruto:elements",
    ACTIVE_ELEMENT: "naruto:active_element",
    KEKKEI_GENKAI: "naruto:kekkei_genkai",
    SHARINGAN_STAGE: "naruto:sharingan_stage",
    MS_STRAIN: "naruto:ms_strain",
    SUSANOO_VARIANT: "naruto:susanoo_variant",
    SUSANOO_STAGE: "naruto:susanoo_stage",
    SUSANOO_HP: "naruto:susanoo_hp",
    EDO_ROSTER: "naruto:edo_roster",
    EDO_ACTIVE_ID: "naruto:edo_active_id",
    MODE_ACTIVE: "naruto:mode_active",
    HUNDRED_HEALINGS_POOL: "naruto:hundred_healings_pool",
    TAILED_BEAST: "naruto:tailed_beast",
    BIJUU_STAGE: "naruto:bijuu_stage",
    BIJUU_BOND: "naruto:bijuu_bond",
    BIJUU_RAGE: "naruto:bijuu_rage",
    AKATSUKI_RINGS: "naruto:akatsuki_rings",
    AKATSUKI_DEFEATED: "naruto:akatsuki_defeated",
    COLD_LEVEL: "naruto:cold_level",
    EXAM_STATUS: "naruto:exam_status",

    UNLOCKED_JUTSUS: "naruto:unlocked_jutsus",
    EQUIPPED_JUTSU: "naruto:equipped_jutsu",
    QUICK_SLOTS: "naruto:quick_slots",
    HIRAISHIN_MARKS: "naruto:hiraishin_marks",
    ACTIVE_QUEST: "naruto:active_quest",
    SETTINGS: "naruto:settings"
};

export const WORLD_DP = {
    ALLOW_BLOCK_DESTRUCTION: "naruto:allow_block_destruction",
    FRIENDLY_FIRE: "naruto:friendly_fire",
    GACHA_CLAN_ONLY: "naruto:gacha_clan_only",
    STARTER_KIT_MODE: "naruto:starter_kit_mode",
    UNIQUE_BIJUU: "naruto:unique_bijuu",
    BIJUU_OWNERS: "naruto:bijuu_owners",
    SUSANOO_PERFECT_ENABLED: "naruto:susanoo_perfect_enabled",
    EDO_ENABLED: "naruto:edo_enabled",
    DISASTERS_ENABLED: "naruto:disasters_enabled",
    ACTIVE_DISASTER: "naruto:active_disaster",
    DISASTER_END_TICK: "naruto:disaster_end_tick",
    DISASTER_COOLDOWN_TICK: "naruto:disaster_cooldown_tick",
    SPAWN_CENTER: "naruto:spawn_center",
    PERF_MODE: "naruto:perf_mode"
};

export const RANKS = [
    { index: 0, name: "Học viên", xpRequired: 0, baseChakra: 100 },
    { index: 1, name: "Genin", xpRequired: 150, baseChakra: 180 },
    { index: 2, name: "Chunin", xpRequired: 450, baseChakra: 300 },
    { index: 3, name: "Jonin", xpRequired: 1000, baseChakra: 460 },
    { index: 4, name: "ANBU", xpRequired: 1900, baseChakra: 680 },
    { index: 5, name: "Kage", xpRequired: 3200, baseChakra: 1000 }
];

export const CLAN_DISPLAY_NAMES = {
    uchiha: "Uchiha",
    senju: "Senju",
    uzumaki: "Uzumaki",
    hyuga: "Hyuga",
    hatake: "Hatake",
    nara: "Nara",
    akimichi: "Akimichi",
    yamanaka: "Yamanaka",
    aburame: "Aburame",
    inuzuka: "Inuzuka",
    kaguya: "Kaguya",
    civilian: "Dân thường"
};

export const VILLAGE_DISPLAY_NAMES = {
    leaf: "Làng Lá (Konoha)",
    sand: "Làng Cát (Suna)",
    mist: "Làng Sương (Kiri)",
    cloud: "Làng Mây (Kumo)",
    stone: "Làng Đá (Iwa)",
    rogue: "Nhẫn Giả Lưu Vong"
};

export const ELEMENT_DISPLAY_NAMES = {
    fire: "Hỏa Độn",
    water: "Thủy Độn",
    wind: "Phong Độn",
    lightning: "Lôi Độn",
    earth: "Thổ Độn",
    yin: "Âm Độn",
    yang: "Dương Độn",
    mokuton: "Mộc Độn",
    hyoton: "Băng Độn",
    yoton: "Dung Độn",
    none: "Chưa mở"
};

export const PLAYER_TAGS = {
    CLAN_CHOSEN: "naruto:clan_chosen",
    ADMIN: "naruto_admin"
};

export const SPAWN_SAFE_RADIUS = 48;
export const MAX_STAT_VALUE = 50;
