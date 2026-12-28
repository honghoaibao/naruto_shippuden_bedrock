import { system, world } from "@minecraft/server";
import { PLAYER_DP, PLAYER_TAGS } from "./config/constants.js";
import { isOutOfCombat, processChakraTick } from "./chakra.js";
import { ensureHudSidebar, resetSidebarCache, updatePlayerActionBar, updateSidebarHud } from "./hud.js";
import { addNinjaXp } from "./rank.js";
import { cycleQuickSlot, giveStarterItems, isPlayerAdmin, openNinjaScrollMenu } from "./settings_ui.js";
import { computeMaxChakra } from "./stats.js";
import { ensurePlayerProfile, ensureWorldDefaults } from "./utils/storage.js";
import { CLANS, applyClanToPlayer } from "./clans/clan_data.js";
import { registerClanHooks } from "./clans/clan_hooks.js";
import { cleanupClanEffects, processAburameParasitesTick, processClanPassivesTick } from "./clans/clan_passives.js";

function markHeldItemUnbreakable(player) {
    const inv = player.getComponent("inventory")?.container;
    if (!inv) {
        return;
    }
    const slot = player.selectedSlotIndex;
    const item = inv.getItem(slot);
    if (!item) {
        return;
    }
    const durComp = item.getComponent("minecraft:durability");
    if (durComp && "unbreakable" in durComp && !durComp.unbreakable) {
        durComp.unbreakable = true;
        inv.setItem(slot, item);
    }
}

system.beforeEvents.startup.subscribe((event) => {
    event.itemComponentRegistry.registerCustomComponent("naruto:ninja_scroll_use", {
        onUse(ev) {
            const source = ev.source;
            if (source?.typeId !== "minecraft:player") {
                return;
            }
            system.run(() => {
                markHeldItemUnbreakable(source);
                ensurePlayerProfile(source);
                openNinjaScrollMenu(source);
            });
        }
    });

    event.itemComponentRegistry.registerCustomComponent("naruto:jutsu_caster_use", {
        onUse(ev) {
            const source = ev.source;
            if (source?.typeId !== "minecraft:player") {
                return;
            }
            system.run(() => {
                markHeldItemUnbreakable(source);
                ensurePlayerProfile(source);
                if (source.isSneaking) {
                    cycleQuickSlot(source);
                } else {
                    const equipped = String(source.getDynamicProperty(PLAYER_DP.EQUIPPED_JUTSU) ?? "naruto:shunshin");
                    source.sendMessage(`§b[Jutsu] §fChiêu đang chọn: §e${equipped}`);
                }
            });
        }
    });
});

world.afterEvents.worldLoad.subscribe(() => {
    system.run(() => {
        ensureWorldDefaults();
        resetSidebarCache();
        ensureHudSidebar();
        registerClanHooks();

        for (const player of world.getAllPlayers()) {
            ensurePlayerProfile(player);
            giveStarterItems(player, true);
        }

        // Interval 10 ticks (0.5s): hồi Chakra & cập nhật HUD
        system.runInterval(() => {
            const currentTick = system.currentTick;
            const players = world.getAllPlayers();
            for (const player of players) {
                if (!player?.isValid) {
                    continue;
                }
                ensurePlayerProfile(player);
                processChakraTick(player, currentTick);
                updatePlayerActionBar(player);
            }
            updateSidebarHud(players, currentTick);
        }, 10);

        // Interval 20 ticks (1s): nội tại 12 Gia Tộc & ký sinh Aburame (đúng ngân sách hiệu năng 26.10)
        system.runInterval(() => {
            const currentTick = system.currentTick;
            for (const player of world.getAllPlayers()) {
                if (!player?.isValid) {
                    continue;
                }
                ensurePlayerProfile(player);
                const inCombat = !isOutOfCombat(player.id, currentTick);
                processClanPassivesTick(player, currentTick, inCombat);
            }
            processAburameParasitesTick();
        }, 20);
    });
});

world.afterEvents.playerSpawn.subscribe((ev) => {
    const player = ev.player;
    if (!player?.isValid) {
        return;
    }
    system.run(() => {
        ensureWorldDefaults();
        const isFirstTime = player.getDynamicProperty(PLAYER_DP.INITIALIZED) !== true;
        ensurePlayerProfile(player);
        if (isFirstTime || ev.initialSpawn) {
            giveStarterItems(player, true);
            if (isFirstTime || !player.hasTag(PLAYER_TAGS.CLAN_CHOSEN)) {
                player.sendMessage("§a[Naruto Shippuden] §fHãy mở §eCuộn Bí Kíp Ninja §fđể chọn hoặc quay §bGia Tộc§f đầu tiên của bạn!");
            }
        }
    });
});

system.afterEvents.scriptEventReceive.subscribe((ev) => {
    const source = ev.sourceEntity;
    if (source?.typeId !== "minecraft:player") {
        return;
    }

    if (ev.id === "naruto:starter") {
        system.run(() => {
            ensurePlayerProfile(source);
            giveStarterItems(source, true);
            source.sendMessage("§a[Naruto] §fĐã kiểm tra & cấp lại vật phẩm khởi đầu bị thiếu.");
        });
        return;
    }

    // Các lệnh test nhanh dành cho Operator / tag naruto_admin
    if (ev.id === "naruto:clan_reset") {
        system.run(() => {
            if (!isPlayerAdmin(source)) {
                source.sendMessage("§c[Admin] §fCần quyền Operator hoặc tag 'naruto_admin'.");
                return;
            }
            ensurePlayerProfile(source);
            cleanupClanEffects(source);
            source.removeTag(PLAYER_TAGS.CLAN_CHOSEN);
            source.setDynamicProperty(PLAYER_DP.CLAN, "civilian");
            source.setDynamicProperty(PLAYER_DP.SHARINGAN_STAGE, 0);
            source.setDynamicProperty(PLAYER_DP.KEKKEI_GENKAI, "[]");
            computeMaxChakra(source);
            source.sendMessage("§e[Test] §fĐã reset Gia Tộc! Mở Cuộn Bí Kíp Ninja để chọn/quay lại miễn phí.");
        });
        return;
    }

    if (ev.id === "naruto:clan_set") {
        system.run(() => {
            if (!isPlayerAdmin(source)) {
                source.sendMessage("§c[Admin] §fCần quyền Operator hoặc tag 'naruto_admin'.");
                return;
            }
            const clanId = String(ev.message ?? "").trim().toLowerCase();
            if (!CLANS[clanId]) {
                source.sendMessage(`§c[Test] §fMã tộc không hợp lệ. Chọn: ${Object.keys(CLANS).join(", ")}`);
                return;
            }
            ensurePlayerProfile(source);
            cleanupClanEffects(source);
            const clan = applyClanToPlayer(source, clanId);
            const maxC = computeMaxChakra(source);
            source.setDynamicProperty(PLAYER_DP.CHAKRA, maxC);
            source.sendMessage(`§a[Test] §fĐã gán gia tộc: §e${clan.name} §7(Max Chakra: ${maxC})`);
        });
        return;
    }

    if (ev.id === "naruto:test_xp") {
        system.run(() => {
            if (!isPlayerAdmin(source)) {
                source.sendMessage("§c[Admin] §fCần quyền Operator hoặc tag 'naruto_admin'.");
                return;
            }
            const amount = Math.max(1, parseInt(String(ev.message ?? "150"), 10) || 150);
            ensurePlayerProfile(source);
            addNinjaXp(source, amount, true);
            source.sendMessage(`§a[Test] §fĐã cộng XP nhiệm vụ gốc ${amount} (áp dụng hệ số tộc nếu có).`);
        });
    }
});
