import { world } from "@minecraft/server";
import { ELEMENT_DISPLAY_NAMES, PLAYER_DP, WORLD_DP } from "../config/constants.js";
import { getClanElementDamageMultiplier, getClanRangedJutsuMultiplier } from "../clans/clan_passives.js";
import { getEquipmentJutsuDmgMultiplier, getPlayerRings } from "../items/equipment_system.js";
import { parseJsonSafe } from "../utils/helpers.js";

export const BASIC_ELEMENTS = ["fire", "water", "wind", "lightning", "earth"];

// Hỏa > Phong > Lôi > Thổ > Thủy > Hỏa
const ELEMENT_COUNTERS = {
    fire: "wind",
    wind: "lightning",
    lightning: "earth",
    earth: "water",
    water: "fire"
};

export function getPlayerElements(player) {
    const raw = parseJsonSafe(player.getDynamicProperty(PLAYER_DP.ELEMENTS), []);
    if (!Array.isArray(raw)) {
        return [];
    }
    return raw.filter((e) => typeof e === "string" && e !== "none");
}

export function ensurePlayerActiveElement(player) {
    const elements = getPlayerElements(player);
    let active = String(player.getDynamicProperty(PLAYER_DP.ACTIVE_ELEMENT) ?? "none");
    if (elements.length > 0 && !elements.includes(active)) {
        active = elements[0];
        player.setDynamicProperty(PLAYER_DP.ACTIVE_ELEMENT, active);
    }
    return active;
}

export function getElementCounterMultiplier(attackElem, defendElem) {
    if (!attackElem || !defendElem || attackElem === "none" || defendElem === "none") {
        return 1.0;
    }
    if (ELEMENT_COUNTERS[attackElem] === defendElem) {
        return 1.25;
    }
    if (ELEMENT_COUNTERS[defendElem] === attackElem) {
        return 0.80;
    }
    return 1.0;
}

export function getActiveDisaster() {
    return String(world.getDynamicProperty(WORLD_DP.ACTIVE_DISASTER) ?? "none").toLowerCase();
}

function isRainingOrStorm(dimension) {
    try {
        const w = String(dimension?.getWeather?.() ?? "").toLowerCase();
        return { isRain: w === "rain" || w === "thunder", isThunder: w === "thunder" };
    } catch {
        return { isRain: false, isThunder: false };
    }
}

export function getEnvironmentalMultiplier(caster, target, element) {
    if (!element || element === "none") {
        return { mult: 1.0, label: "" };
    }
    const dim = caster?.dimension;
    const dimId = String(dim?.id ?? "").toLowerCase();
    const isNether = dimId.includes("nether");
    const disaster = getActiveDisaster();
    const y = Number(caster?.location?.y ?? 64);
    const { isRain, isThunder } = isRainingOrStorm(dim);
    let mult = 1.0;
    const tags = [];

    if (element === "fire") {
        if (isNether || disaster === "volcanic" || disaster === "meteor_shower") {
            mult *= 1.25;
            tags.push("Hỏa cường hóa");
        } else if (isRain || disaster === "blizzard") {
            mult *= 0.85;
            tags.push("Mưa/Tuyết giảm Hỏa");
        }
    } else if (element === "water") {
        if (isNether) {
            mult *= 0.75;
            tags.push("Nether giảm Thủy");
        } else {
            if (isThunder || disaster === "storm" || disaster === "fog") {
                mult *= 1.22;
                tags.push("Bão/Sương tăng Thủy");
            } else if (isRain) {
                mult *= 1.15;
                tags.push("Mưa tăng Thủy");
            }
            if (caster?.isInWater) {
                mult *= 1.10;
                tags.push("Gần nguồn nước");
            }
        }
    } else if (element === "wind") {
        if (disaster === "tornado") {
            mult *= 1.30;
            tags.push("Cộng hưởng Lốc xoáy");
        } else if (y >= 100 || disaster === "sandstorm") {
            mult *= 1.18;
            tags.push("Gió cao / Bão cát");
        }
    } else if (element === "lightning") {
        if (isThunder || disaster === "storm") {
            mult *= 1.25;
            tags.push("Bão Lôi tăng Sét");
        } else if (target?.isInWater || isRain) {
            mult *= 1.20;
            tags.push("Dẫn điện nước");
        }
        if (target?.typeId === "naruto:boss_deidara") {
            mult *= 1.50;
            tags.push("Khắc chế Deidara");
        }
    } else if (element === "earth") {
        if (y <= 55 || disaster === "earthquake" || disaster === "sandstorm") {
            mult *= 1.18;
            tags.push("Mạch đất / Địa chấn");
        }
    }

    return {
        mult: Number(mult.toFixed(2)),
        label: tags.join(", ")
    };
}

export function computeJutsuDamage(caster, target, jutsuDef, baseDamage) {
    const statNin = Number(caster.getDynamicProperty(PLAYER_DP.STAT_NIN) ?? 0);
    const rankIndex = Number(caster.getDynamicProperty(PLAYER_DP.RANK_INDEX) ?? 0);
    const element = jutsuDef.element ?? "none";

    let dmg = baseDamage * (1 + statNin * 0.02);
    if (rankIndex >= 5) {
        dmg *= 1.20; // Kage bonus
    }
    dmg *= getClanElementDamageMultiplier(caster, element);
    if (jutsuDef.ranged) {
        dmg *= getClanRangedJutsuMultiplier(caster);
    }
    dmg *= getEquipmentJutsuDmgMultiplier(caster);

    // Ring bonuses cho từng hệ nguyên tố
    const rings = getPlayerRings(caster);
    if (element === "fire" && rings.has("naruto:ring_shu")) {
        dmg *= 1.12;
    } else if (element === "water" && rings.has("naruto:ring_nan")) {
        dmg *= 1.15;
    }

    // Mode bonus (Sage Mode)
    const activeMode = String(caster.getDynamicProperty(PLAYER_DP.MODE_ACTIVE) ?? "none");
    if (activeMode === "sage") {
        dmg *= 1.40;
    }

    // Element matchup với người chơi khác (nếu đang bật PvP)
    let effMult = 1.0;
    if (target?.typeId === "minecraft:player" && element !== "none") {
        const targetElem = String(target.getDynamicProperty(PLAYER_DP.ACTIVE_ELEMENT) ?? "none");
        effMult = getElementCounterMultiplier(element, targetElem);
        dmg *= effMult;
    }

    const env = getEnvironmentalMultiplier(caster, target, element);
    dmg *= env.mult;

    return {
        damage: Math.max(1, Math.round(dmg * 10) / 10),
        envMult: env.mult,
        envLabel: env.label,
        effMult,
        elementName: ELEMENT_DISPLAY_NAMES[element] ?? "Chung"
    };
}
