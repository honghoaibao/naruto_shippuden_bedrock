import { PLAYER_DP } from "./config/constants.js";

export function getRyo(player) {
    return Number(player.getDynamicProperty(PLAYER_DP.RYO) ?? 0);
}

export function addRyo(player, amount) {
    if (!player.isValid || amount === 0) {
        return getRyo(player);
    }
    const next = Math.max(0, getRyo(player) + Math.round(amount));
    player.setDynamicProperty(PLAYER_DP.RYO, next);
    return next;
}

export function spendRyo(player, amount) {
    if (!player.isValid || amount <= 0) {
        return false;
    }
    const current = getRyo(player);
    if (current < amount) {
        return false;
    }
    player.setDynamicProperty(PLAYER_DP.RYO, current - amount);
    return true;
}
