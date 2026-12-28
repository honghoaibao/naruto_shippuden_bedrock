import { system, world } from "@minecraft/server";
import { consumeChakra } from "../chakra.js";
import { isLowMobileMode } from "../utils/helpers.js";

const CHAKRA_COST_PER_HALF_SEC = 2; // 4 Chakra / giây khi đang chạy Ninja
const DOUBLE_SNEAK_WINDOW_TICKS = 14; // 0.7s

const activeSprintSet = new Set();
const wasSneakingMap = new Map();
const lastSneakEdgeTick = new Map();

export function isChakraSprintActive(playerId) {
    return activeSprintSet.has(playerId);
}

export function setChakraSprint(player, enabled, silent = false) {
    if (!player?.isValid) return false;
    if (enabled) {
        if (activeSprintSet.has(player.id)) return true;
        activeSprintSet.add(player.id);
        player.addTag("naruto_chakra_sprint");
        if (!silent) {
            player.playSound("random.orb", { volume: 0.55, pitch: 1.45 });
            player.onScreenDisplay?.setActionBar("§b§lCHẠY NINJA BẬT §7(-4 Chakra/s · Nhồi ngồi 2 lần để tắt)");
        }
        return true;
    }
    if (!activeSprintSet.has(player.id)) return false;
    activeSprintSet.delete(player.id);
    player.removeTag("naruto_chakra_sprint");
    try {
        player.removeEffect("speed");
    } catch {
        // ignore
    }
    if (!silent) {
        player.onScreenDisplay?.setActionBar("§7Chạy Ninja: Đã tắt");
    }
    return false;
}

export function toggleChakraSprint(player) {
    return setChakraSprint(player, !isChakraSprintActive(player.id));
}

export function processChakraSprintToggleTick(player, currentTick) {
    if (!player?.isValid) return;
    const sneaking = Boolean(player.isSneaking);
    const was = wasSneakingMap.get(player.id) ?? false;
    wasSneakingMap.set(player.id, sneaking);

    // Rising edge: player just tapped Sneak
    if (sneaking && !was) {
        const lastTick = lastSneakEdgeTick.get(player.id) ?? -9999;
        if (currentTick - lastTick <= DOUBLE_SNEAK_WINDOW_TICKS) {
            lastSneakEdgeTick.delete(player.id);
            toggleChakraSprint(player);
        } else {
            lastSneakEdgeTick.set(player.id, currentTick);
        }
    }
}

export function processChakraSprintTick(player, currentTick) {
    if (!player?.isValid) return;
    if (!activeSprintSet.has(player.id)) return;

    const vel = player.getVelocity?.() ?? { x: 0, z: 0 };
    const hSpeed = Math.hypot(vel.x ?? 0, vel.z ?? 0);
    const isMoving = hSpeed > 0.14 && !player.isSneaking && !player.isSwimming;

    if (!isMoving) return;

    const ok = consumeChakra(player, CHAKRA_COST_PER_HALF_SEC, currentTick);
    if (!ok) {
        setChakraSprint(player, false, true);
        player.sendMessage("§c[Chạy Ninja] §fKhông đủ Chakra — đã chuyển về chạy bình thường!");
        return;
    }

    try {
        player.addEffect("speed", 16, { amplifier: 1, showParticles: false });
        player.playAnimation("animation.naruto_player.naruto_run", {
            blendOutTime: 0.14,
            controller: "naruto_chakra_sprint_ctrl",
            stopExpression: "!q.is_sprinting || q.is_sneaking || q.is_swimming || q.ground_speed <= 0.15"
        });
        if (!isLowMobileMode()) {
            player.dimension.spawnParticle("minecraft:cloud", {
                x: player.location.x,
                y: player.location.y + 0.15,
                z: player.location.z
            });
        }
        player.onScreenDisplay?.setActionBar("§bChạy Ninja §7(Tốc độ II · -4 Chakra/s)");
    } catch {
        // Fallback safely
    }
}

export function registerChakraSprintCleanup() {
    world.afterEvents.playerLeave?.subscribe((ev) => {
        activeSprintSet.delete(ev.playerId);
        wasSneakingMap.delete(ev.playerId);
        lastSneakEdgeTick.delete(ev.playerId);
    });
}
