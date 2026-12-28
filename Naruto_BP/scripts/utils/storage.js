import { world } from "@minecraft/server";
import { PLAYER_DP, WORLD_DP } from "../config/constants.js";
import { parseJsonSafe } from "./helpers.js";

const DEFAULT_PLAYER_SETTINGS = {
    showHudDetail: false,
    autoSubstitute: true,
    susanooAutoShield: true,
    mobileAimAssist: true
};

export function ensureWorldDefaults() {
    if (world.getDynamicProperty(WORLD_DP.ALLOW_BLOCK_DESTRUCTION) === undefined) {
        world.setDynamicProperty(WORLD_DP.ALLOW_BLOCK_DESTRUCTION, false);
    }
    if (world.getDynamicProperty(WORLD_DP.FRIENDLY_FIRE) === undefined) {
        world.setDynamicProperty(WORLD_DP.FRIENDLY_FIRE, false);
    }
    if (world.getDynamicProperty(WORLD_DP.GACHA_CLAN_ONLY) === undefined) {
        world.setDynamicProperty(WORLD_DP.GACHA_CLAN_ONLY, false);
    }
    if (world.getDynamicProperty(WORLD_DP.STARTER_KIT_MODE) === undefined) {
        world.setDynamicProperty(WORLD_DP.STARTER_KIT_MODE, "minimal");
    }
    if (world.getDynamicProperty(WORLD_DP.UNIQUE_BIJUU) === undefined) {
        world.setDynamicProperty(WORLD_DP.UNIQUE_BIJUU, false);
    }
    if (world.getDynamicProperty(WORLD_DP.BIJUU_OWNERS) === undefined) {
        world.setDynamicProperty(WORLD_DP.BIJUU_OWNERS, "{}");
    }
    if (world.getDynamicProperty(WORLD_DP.SUSANOO_PERFECT_ENABLED) === undefined) {
        world.setDynamicProperty(WORLD_DP.SUSANOO_PERFECT_ENABLED, true);
    }
    if (world.getDynamicProperty(WORLD_DP.EDO_ENABLED) === undefined) {
        world.setDynamicProperty(WORLD_DP.EDO_ENABLED, true);
    }
    if (world.getDynamicProperty(WORLD_DP.DISASTERS_ENABLED) === undefined) {
        world.setDynamicProperty(WORLD_DP.DISASTERS_ENABLED, true);
    }
    if (world.getDynamicProperty(WORLD_DP.ACTIVE_DISASTER) === undefined) {
        world.setDynamicProperty(WORLD_DP.ACTIVE_DISASTER, "none");
    }
    if (world.getDynamicProperty(WORLD_DP.DISASTER_END_TICK) === undefined) {
        world.setDynamicProperty(WORLD_DP.DISASTER_END_TICK, 0);
    }
    if (world.getDynamicProperty(WORLD_DP.DISASTER_COOLDOWN_TICK) === undefined) {
        world.setDynamicProperty(WORLD_DP.DISASTER_COOLDOWN_TICK, 0);
    }
    if (world.getDynamicProperty(WORLD_DP.PERF_MODE) === undefined) {
        world.setDynamicProperty(WORLD_DP.PERF_MODE, "normal");
    }
    if (world.getDynamicProperty(WORLD_DP.SPAWN_CENTER) === undefined) {
        const defaultSpawn = world.getDefaultSpawnLocation();
        world.setDynamicProperty(WORLD_DP.SPAWN_CENTER, JSON.stringify({
            x: defaultSpawn.x,
            y: defaultSpawn.y,
            z: defaultSpawn.z
        }));
    }
}

export function ensurePlayerProfile(player) {
    if (!player.isValid) {
        return;
    }
    if (player.getDynamicProperty(PLAYER_DP.INITIALIZED) === true) {
        return;
    }

    player.setDynamicProperty(PLAYER_DP.INITIALIZED, true);
    player.setDynamicProperty(PLAYER_DP.CHAKRA, 100);
    player.setDynamicProperty(PLAYER_DP.MAX_CHAKRA, 100);
    player.setDynamicProperty(PLAYER_DP.CHAKRA_RESERVED, 0);
    player.setDynamicProperty(PLAYER_DP.XP, 0);
    player.setDynamicProperty(PLAYER_DP.RANK_INDEX, 0);
    player.setDynamicProperty(PLAYER_DP.SP, 0);
    player.setDynamicProperty(PLAYER_DP.RYO, 100);
    player.setDynamicProperty(PLAYER_DP.KILLS_TOTAL, 0);
    player.setDynamicProperty(PLAYER_DP.BOSS_KILLS, 0);

    player.setDynamicProperty(PLAYER_DP.STAT_NIN, 0);
    player.setDynamicProperty(PLAYER_DP.STAT_TAI, 0);
    player.setDynamicProperty(PLAYER_DP.STAT_GEN, 0);
    player.setDynamicProperty(PLAYER_DP.STAT_MED, 0);

    player.setDynamicProperty(PLAYER_DP.CLAN, "civilian");
    player.setDynamicProperty(PLAYER_DP.VILLAGE, "leaf");
    player.setDynamicProperty(PLAYER_DP.ELEMENTS, "[]");
    player.setDynamicProperty(PLAYER_DP.ACTIVE_ELEMENT, "none");
    player.setDynamicProperty(PLAYER_DP.KEKKEI_GENKAI, "[]");
    player.setDynamicProperty(PLAYER_DP.SHARINGAN_STAGE, 0);
    player.setDynamicProperty(PLAYER_DP.MS_STRAIN, 0);
    player.setDynamicProperty(PLAYER_DP.SUSANOO_VARIANT, "none");
    player.setDynamicProperty(PLAYER_DP.SUSANOO_STAGE, 0);
    player.setDynamicProperty(PLAYER_DP.SUSANOO_HP, 0);
    player.setDynamicProperty(PLAYER_DP.EDO_ROSTER, "[]");
    player.setDynamicProperty(PLAYER_DP.EDO_ACTIVE_ID, "");
    player.setDynamicProperty(PLAYER_DP.MODE_ACTIVE, "none");
    player.setDynamicProperty(PLAYER_DP.HUNDRED_HEALINGS_POOL, 0);
    player.setDynamicProperty(PLAYER_DP.TAILED_BEAST, 0);
    player.setDynamicProperty(PLAYER_DP.BIJUU_STAGE, 0);
    player.setDynamicProperty(PLAYER_DP.BIJUU_BOND, 0);
    player.setDynamicProperty(PLAYER_DP.BIJUU_RAGE, 0);
    player.setDynamicProperty(PLAYER_DP.AKATSUKI_RINGS, "[]");
    player.setDynamicProperty(PLAYER_DP.AKATSUKI_DEFEATED, "[]");
    player.setDynamicProperty(PLAYER_DP.COLD_LEVEL, 0);
    player.setDynamicProperty(PLAYER_DP.EXAM_STATUS, "none");

    player.setDynamicProperty(PLAYER_DP.UNLOCKED_JUTSUS, '["naruto:shunshin","naruto:substitution"]');
    player.setDynamicProperty(PLAYER_DP.EQUIPPED_JUTSU, "naruto:shunshin");
    player.setDynamicProperty(PLAYER_DP.QUICK_SLOTS, '["naruto:shunshin","naruto:substitution","",""]');
    player.setDynamicProperty(PLAYER_DP.HIRAISHIN_MARKS, "[]");
    player.setDynamicProperty(PLAYER_DP.ACTIVE_QUEST, "null");
    player.setDynamicProperty(PLAYER_DP.SETTINGS, JSON.stringify(DEFAULT_PLAYER_SETTINGS));
}

export function getPlayerSettings(player) {
    const raw = player.getDynamicProperty(PLAYER_DP.SETTINGS);
    const parsed = parseJsonSafe(raw, {});
    return { ...DEFAULT_PLAYER_SETTINGS, ...parsed };
}

export function setPlayerSettings(player, nextSettings) {
    const merged = { ...getPlayerSettings(player), ...nextSettings };
    player.setDynamicProperty(PLAYER_DP.SETTINGS, JSON.stringify(merged));
    return merged;
}

export function getPlayerJsonArray(player, dpKey) {
    const arr = parseJsonSafe(player.getDynamicProperty(dpKey), []);
    return Array.isArray(arr) ? arr : [];
}
