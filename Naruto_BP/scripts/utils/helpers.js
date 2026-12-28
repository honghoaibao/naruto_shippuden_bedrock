import { world } from "@minecraft/server";
import { SPAWN_SAFE_RADIUS, WORLD_DP } from "../config/constants.js";

export function parseJsonSafe(raw, fallback) {
    if (typeof raw !== "string" || raw.length === 0) {
        return fallback;
    }
    try {
        return JSON.parse(raw);
    } catch {
        return fallback;
    }
}

export function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
}

export function isNearSpawnSafeZone(dimension, location) {
    if (dimension.id !== "minecraft:overworld") {
        return false;
    }
    const rawCenter = world.getDynamicProperty(WORLD_DP.SPAWN_CENTER);
    const center = parseJsonSafe(rawCenter, null);
    if (!center) {
        return false;
    }
    const dx = location.x - center.x;
    const dz = location.z - center.z;
    return Math.hypot(dx, dz) <= SPAWN_SAFE_RADIUS;
}

export function findSafeTeleportSpot(dimension, targetPos) {
    const baseX = Math.floor(targetPos.x);
    const baseZ = Math.floor(targetPos.z);
    const startY = clamp(Math.floor(targetPos.y), dimension.heightRange.min + 1, dimension.heightRange.max - 3);

    for (let dy = 0; dy <= 4; dy++) {
        const y = startY + dy;
        const feetBlock = dimension.getBlock({ x: baseX, y, z: baseZ });
        const headBlock = dimension.getBlock({ x: baseX, y: y + 1, z: baseZ });
        if (feetBlock && headBlock && feetBlock.isAir && headBlock.isAir) {
            return { x: baseX + 0.5, y, z: baseZ + 0.5 };
        }
    }
    return null;
}

export function makeProgressBar(current, max, length = 10) {
    const safeMax = Math.max(1, max);
    const ratio = clamp(current / safeMax, 0, 1);
    const filled = Math.round(ratio * length);
    return "█".repeat(filled) + "░".repeat(Math.max(0, length - filled));
}

export function isLowMobileMode() {
    return String(world.getDynamicProperty(WORLD_DP.PERF_MODE) ?? "normal") === "low_mobile";
}
