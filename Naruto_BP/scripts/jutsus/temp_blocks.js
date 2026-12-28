import { world } from "@minecraft/server";
import { isNearSpawnSafeZone } from "../utils/helpers.js";

const BLOCKED_TYPE_IDS = new Set([
    "minecraft:bedrock",
    "minecraft:barrier",
    "minecraft:command_block",
    "minecraft:chain_command_block",
    "minecraft:repeating_command_block",
    "minecraft:structure_block",
    "minecraft:jigsaw",
    "minecraft:obsidian",
    "minecraft:crying_obsidian",
    "minecraft:end_portal",
    "minecraft:end_portal_frame",
    "minecraft:portal",
    "minecraft:reinforced_deepslate",
    "minecraft:respawn_anchor",
    "minecraft:beacon",
    "minecraft:chest",
    "minecraft:trapped_chest",
    "minecraft:barrel",
    "minecraft:ender_chest",
    "minecraft:shulker_box",
    "minecraft:furnace",
    "minecraft:blast_furnace",
    "minecraft:smoker",
    "minecraft:hopper",
    "minecraft:dispenser",
    "minecraft:dropper",
    "minecraft:brewing_stand",
    "minecraft:lectern"
]);

/** @type {Map<string, { dimId: string, x: number, y: number, z: number, origPerm: any, expireTick: number }>} */
const tempBlockMap = new Map();

function makeKey(dimId, x, y, z) {
    return `${dimId}|${Math.floor(x)}|${Math.floor(y)}|${Math.floor(z)}`;
}

export function canTemporarilyReplaceBlock(block) {
    if (!block?.isValid) {
        return false;
    }
    const typeId = String(block.typeId ?? "");
    if (BLOCKED_TYPE_IDS.has(typeId)) {
        return false;
    }
    if (typeId.includes("shulker_box") || typeId.includes("sign") || typeId.includes("bed")) {
        return false;
    }
    // Kiểm tra component an toàn chuẩn Bedrock 26.10 (tránh đè lên rương/kho đồ)
    try {
        if (typeof block.hasComponent === "function") {
            if (block.hasComponent("minecraft:inventory") || block.hasComponent("minecraft:sign")) {
                return false;
            }
        }
    } catch {
        // Bỏ qua nếu block không hỗ trợ query component
    }
    return true;
}

export function placeTemporaryBlock(dimension, pos, newTypeId, durationTicks, currentTick, onlyReplaceAirOrLiquid = true) {
    if (!dimension) {
        return false;
    }
    const bx = Math.floor(pos.x);
    const by = Math.floor(pos.y);
    const bz = Math.floor(pos.z);
    if (by < -60 || by > 315) {
        return false;
    }
    if (isNearSpawnSafeZone(dimension, { x: bx, y: by, z: bz })) {
        return false;
    }

    let block;
    try {
        block = dimension.getBlock({ x: bx, y: by, z: bz });
    } catch {
        return false;
    }
    if (!block || !canTemporarilyReplaceBlock(block)) {
        return false;
    }

    const typeId = String(block.typeId ?? "");
    const replaceable =
        block.isAir ||
        block.isLiquid ||
        typeId === "minecraft:short_grass" ||
        typeId === "minecraft:tall_grass" ||
        typeId === "minecraft:snow_layer" ||
        typeId === "minecraft:fern" ||
        typeId === "minecraft:deadbush";

    if (onlyReplaceAirOrLiquid && !replaceable) {
        return false;
    }

    const key = makeKey(dimension.id, bx, by, bz);
    if (!tempBlockMap.has(key)) {
        try {
            const origPerm = block.permutation;
            tempBlockMap.set(key, {
                dimId: dimension.id,
                x: bx,
                y: by,
                z: bz,
                origPerm,
                expireTick: currentTick + Math.max(20, durationTicks)
            });
        } catch {
            return false;
        }
    } else {
        const entry = tempBlockMap.get(key);
        if (entry) {
            entry.expireTick = Math.max(entry.expireTick, currentTick + Math.max(20, durationTicks));
        }
    }

    try {
        block.setType(newTypeId);
        return true;
    } catch {
        return false;
    }
}

export function processTempBlocksTick(currentTick) {
    if (tempBlockMap.size === 0) {
        return;
    }
    for (const [key, entry] of tempBlockMap.entries()) {
        if (currentTick < entry.expireTick) {
            continue;
        }
        try {
            const dim = world.getDimension(entry.dimId);
            const block = dim.getBlock({ x: entry.x, y: entry.y, z: entry.z });
            if (block?.isValid && entry.origPerm) {
                block.setPermutation(entry.origPerm);
            }
        } catch {
            // Chunk chưa nạp hoặc ngoài phạm vi: thử lại tick sau nếu chưa quá hạn lâu
            if (currentTick < entry.expireTick + 600) {
                continue;
            }
        }
        tempBlockMap.delete(key);
    }
}

export function restoreAllTempBlocks() {
    let restored = 0;
    for (const [key, entry] of tempBlockMap.entries()) {
        try {
            const dim = world.getDimension(entry.dimId);
            const block = dim.getBlock({ x: entry.x, y: entry.y, z: entry.z });
            if (block?.isValid && entry.origPerm) {
                block.setPermutation(entry.origPerm);
                restored++;
            }
        } catch {
            // Bỏ qua chunk chưa tải
        }
        tempBlockMap.delete(key);
    }
    return restored;
}
