import { processChakraSprintTick, processChakraSprintToggleTick, registerChakraSprintCleanup, toggleChakraSprint } from "./combat/chakra_sprint.js";
import { system, world } from "@minecraft/server";
import {
    PLAYER_DP,
    PLAYER_TAGS,
    getJutsuDisplayName
} from "./config/constants.js";
import {
    consumeChakra,
    isOutOfCombat,
    processChakraTick,
    tryActivateChakraFocus
} from "./chakra.js";
import {
    ensureHudSidebar,
    resetSidebarCache,
    updatePlayerActionBar,
    updateSidebarHud
} from "./hud.js";
import { addNinjaXp } from "./rank.js";
import {
    cycleQuickSlot,
    giveItemSafely,
    giveStarterItems,
    isPlayerAdmin,
    openNinjaScrollMenu
} from "./settings_ui.js";
import { computeMaxChakra } from "./stats.js";
import { findSafeTeleportSpot, isLowMobileMode } from "./utils/helpers.js";
import { ensurePlayerProfile, ensureWorldDefaults } from "./utils/storage.js";
import { CLANS, applyClanToPlayer } from "./clans/clan_data.js";
import { registerClanHooks } from "./clans/clan_hooks.js";
import {
    cleanupClanEffects,
    getClanCooldownMultiplier,
    processAburameParasitesTick,
    processClanPassivesTick
} from "./clans/clan_passives.js";
import { openClanSelectionMenu } from "./clans/clan_ui.js";
import {
    getEquipmentCooldownMultiplier,
    processEquipmentTick,
    registerEquipmentComponents,
    registerEquipmentHooks
} from "./items/equipment_system.js";
import {
    castEquippedJutsu,
    processJutsuTick,
    registerJutsuHooks,
    unlockAllJutsusAndElementsForTest
} from "./jutsus/jutsu_engine.js";

function tryCastEquippedJutsu(player) {
    castEquippedJutsu(player, system.currentTick);
}

system.beforeEvents.startup.subscribe((event) => {
    registerEquipmentComponents(event.itemComponentRegistry);
    event.itemComponentRegistry.registerCustomComponent("naruto:ninja_scroll_use", {
        onUse(ev) {
            const source = ev.source;
            if (source?.typeId !== "minecraft:player") {
                return;
            }
            system.run(() => {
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
                ensurePlayerProfile(source);
                if (source.isSneaking) {
                    cycleQuickSlot(source);
                } else {
                    tryCastEquippedJutsu(source);
                }
            });
        }
    });

    event.itemComponentRegistry.registerCustomComponent("naruto:chakra_focus_use", {
        onUse(ev) {
            const source = ev.source;
            if (source?.typeId !== "minecraft:player") {
                return;
            }
            system.run(() => {
                ensurePlayerProfile(source);
                tryActivateChakraFocus(source, system.currentTick);
            });
        }
    });

    event.itemComponentRegistry.registerCustomComponent("naruto:clan_reroll_scroll_use", {
        onUse(ev) {
            const source = ev.source;
            if (source?.typeId !== "minecraft:player") {
                return;
            }
            system.run(() => {
                ensurePlayerProfile(source);
                openClanSelectionMenu(source, false);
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
        registerEquipmentHooks();
        registerJutsuHooks();registerChakraSprintCleanup();system.runInterval(()=>{const t=system.currentTick;for(const p of world.getAllPlayers()){processChakraSprintToggleTick(p,t);}},2);

        for (const player of world.getAllPlayers()) {
            ensurePlayerProfile(player);
            giveStarterItems(player, true);
        }

        const initializedPlayers = new Set();
        world.afterEvents.playerLeave.subscribe((ev) => {
            initializedPlayers.delete(ev.playerId);
        });
        const ensureProfileOnce = (player) => {
            if (!initializedPlayers.has(player.id)) {
                ensurePlayerProfile(player);
                initializedPlayers.add(player.id);
            }
        };
        // Interval 10 ticks (0.5s): hồi Chakra (tối ưu cache profile)
        system.runInterval(() => {
            const currentTick = system.currentTick;
            const players = world.getAllPlayers();
            for (const player of players) {
                if (!player?.isValid) {
                    continue;
                }
                ensureProfileOnce(player);
                processChakraTick(player, currentTick);processChakraSprintTick(player, currentTick);
            }
            processJutsuTick(currentTick);
        }, 10);

        // Interval 20 ticks (1s): Actionbar, Sidebar HUD, nội tại 12 Gia Tộc & ký sinh Aburame
        system.runInterval(() => {
            const currentTick = system.currentTick;
            const players = world.getAllPlayers();
            for (const player of players) {
                if (!player?.isValid) {
                    continue;
                }
                ensurePlayerProfile(player);
                updatePlayerActionBar(player);
                const inCombat = !isOutOfCombat(player.id, currentTick);
                processClanPassivesTick(player, currentTick, inCombat);
                processEquipmentTick(player, currentTick);
            }
            updateSidebarHud(players, currentTick);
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
        ensurePlayerProfile(player);
        if (ev.initialSpawn) {
            giveStarterItems(player, true);
            if (!player.hasTag(PLAYER_TAGS.CLAN_CHOSEN)) {
                player.sendMessage("§a[Naruto Shippuden] §fHãy dùng §eCuộn Bí Kíp Ninja §fđể chọn hoặc quay §bGia Tộc§f đầu tiên của bạn!");
            }
        }
    });
});

system.afterEvents.scriptEventReceive.subscribe((ev) => {
    const source = ev.sourceEntity;
    if (source?.typeId !== "minecraft:player") {
        return;
    }

    if (ev.id === "naruto:chakra_sprint") { system.run(() => { ensurePlayerProfile(source); toggleChakraSprint(source); }); return; } if (ev.id === "naruto:starter") {
        system.run(() => {
            ensurePlayerProfile(source);
            giveStarterItems(source, true);
            source.sendMessage("§a[Naruto] §fĐã kiểm tra & cấp lại vật phẩm khởi đầu bị thiếu.");
        });
        return;
    }

    if (ev.id === "naruto:give_reroll") {
        system.run(() => {
            if (!isPlayerAdmin(source)) {
                source.sendMessage("§c[Admin] §fCần quyền Operator hoặc tag 'naruto_admin'.");
                return;
            }
            giveItemSafely(source, "naruto:clan_reroll_scroll", 1);
            source.sendMessage("§a[Admin] §fĐã nhận 1 §eCuộn Đổi Gia Tộc§f.");
        });
        return;
    }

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
            source.sendMessage("§e[Admin] §fĐã reset Gia Tộc! Mở Cuộn Bí Kíp Ninja để chọn/quay lại miễn phí.");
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
                const list = Object.values(CLANS).map((c) => `${c.name} (${c.id})`).join(", ");
                source.sendMessage(`§c[Admin] §fMã tộc không hợp lệ. Chọn: ${list}`);
                return;
            }
            ensurePlayerProfile(source);
            cleanupClanEffects(source);
            const clan = applyClanToPlayer(source, clanId);
            const maxC = computeMaxChakra(source);
            source.setDynamicProperty(PLAYER_DP.CHAKRA, maxC);
            source.sendMessage(`§a[Admin] §fĐã gán gia tộc: §e${clan.name} §7(Max Chakra: ${maxC})`);
        });
        return;
    }

    if (ev.id === "naruto:unlock_jutsus") {
        system.run(() => {
            if (!isPlayerAdmin(source)) {
                source.sendMessage("§c[Admin] §fCần quyền Operator hoặc tag 'naruto_admin'.");
                return;
            }
            ensurePlayerProfile(source);
            unlockAllJutsusAndElementsForTest(source);
            source.sendMessage("§a[Admin] §fĐã mở khóa đủ 5 Nguyên Tố & toàn bộ 26 Nhẫn Thuật!");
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
            source.sendMessage(`§a[Admin] §fĐã cộng ${amount} XP nhiệm vụ gốc (đã tính hệ số tộc nếu có).`);
        });
    }
});
