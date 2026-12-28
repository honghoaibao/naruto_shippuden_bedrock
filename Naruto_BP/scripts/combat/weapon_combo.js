import { system, world } from "@minecraft/server";
import { restoreChakra } from "../chakra.js";

const WEAPON_CFG = {
  "naruto:samehada": {
    "id": "samehada",
    "maxSteps": 4,
    "window": 38,
    "names": [
      "Cắn ngang vây cá",
      "Xé ngược hút lực",
      "Cạp đúp nuốt Chakra",
      "THỦY LAO HÀM CÁ MẬP"
    ],
    "bonus": [
      0,
      1.8,
      3.0,
      5.8
    ],
    "kb": 1.2,
    "lift": 0.38,
    "sound": "mob.phantom.bite",
    "pitch": 0.9,
    "particle": "minecraft:critical_hit_emitter",
    "special": "samehada"
  },
  "naruto:kubikiribocho": {
    "id": "kubikiribocho",
    "maxSteps": 3,
    "window": 42,
    "names": [
      "Đoạn đầu hoành trảm",
      "Nặng vai phản trảm",
      "ĐẠI ĐAO TRẢM THỦ"
    ],
    "bonus": [
      0,
      2.6,
      6.5
    ],
    "kb": 1.4,
    "lift": 0.42,
    "sound": "random.explode",
    "pitch": 1.0,
    "particle": "minecraft:knockback_roar_particle",
    "special": "kubikiribocho"
  },
  "naruto:shibuki": {
    "id": "shibuki",
    "maxSteps": 4,
    "window": 38,
    "names": [
      "Đập cuộn bùa",
      "Hất kích hỏa",
      "Lùi bước kích nổ",
      "BỘC PHÁ LIÊN HOÀN"
    ],
    "bonus": [
      0,
      1.8,
      2.8,
      6.2
    ],
    "kb": 1.45,
    "lift": 0.44,
    "sound": "random.explode",
    "pitch": 1.3,
    "particle": "minecraft:large_explosion",
    "special": "shibuki"
  },
  "naruto:kusanagi": {
    "id": "kusanagi",
    "maxSteps": 5,
    "window": 34,
    "names": [
      "Rút Iai chớp nhoáng",
      "Chém chéo song ảnh",
      "Cắt ngược thượng thiên",
      "Xoay 360° thanh phong",
      "NHẤT THIỂM"
    ],
    "bonus": [
      0,
      0.9,
      1.5,
      2.2,
      5.0
    ],
    "kb": 0.95,
    "lift": 0.24,
    "sound": "item.trident.throw",
    "pitch": 1.65,
    "particle": "minecraft:critical_hit_emitter",
    "special": "kusanagi"
  },
  "naruto:nuibari": {
    "id": "nuibari",
    "maxSteps": 5,
    "window": 34,
    "names": [
      "Thọc kim trực tuyến",
      "Đâm liên hoàn kép",
      "Xuyên giáp hạ bàn",
      "Khâu vòng trói buộc",
      "ĐOẠT MỆNH NHẤT CHÂM"
    ],
    "bonus": [
      0,
      1.0,
      1.8,
      2.4,
      4.8
    ],
    "kb": 0.72,
    "lift": 0.16,
    "sound": "item.trident.hit",
    "pitch": 1.85,
    "particle": "minecraft:crit",
    "special": "nuibari"
  },
  "naruto:bone_sword": {
    "id": "bone_sword",
    "maxSteps": 4,
    "window": 36,
    "names": [
      "Xẻ sườn cốt nhận",
      "Quất ngược gai xương",
      "Điệu múa xoắn ốc",
      "TẢO QUYẾT CỐT THƯƠNG"
    ],
    "bonus": [
      0,
      1.6,
      2.6,
      4.8
    ],
    "kb": 1.05,
    "lift": 0.34,
    "sound": "mob.skeleton.hurt",
    "pitch": 1.35,
    "particle": "minecraft:basic_smoke_particle",
    "special": "bone_sword"
  },
  "naruto:kiba_blade": {
    "id": "kiba_blade",
    "maxSteps": 6,
    "window": 34,
    "names": [
      "Song lôi chữ X",
      "Chém sét tay phải",
      "Chém sét tay trái",
      "Cắt chéo nâng trời",
      "Lướt xoáy lôi ảnh",
      "BÃO LÔI SONG KIẾM"
    ],
    "bonus": [
      0,
      0.6,
      0.9,
      1.5,
      2.0,
      4.6
    ],
    "kb": 0.92,
    "lift": 0.24,
    "sound": "ambient.weather.thunder",
    "pitch": 1.75,
    "particle": "minecraft:electric_spark_particle",
    "special": "kiba_blade"
  },
  "naruto:hiramekarei": {
    "id": "hiramekarei",
    "maxSteps": 4,
    "window": 38,
    "names": [
      "Khởi khí Chakra",
      "Ép ngang sóng lam",
      "Vươn đại đao",
      "CHAKRA CỰ CHÙY"
    ],
    "bonus": [
      0,
      1.6,
      2.6,
      5.6
    ],
    "kb": 1.32,
    "lift": 0.4,
    "sound": "beacon.power",
    "pitch": 1.4,
    "particle": "minecraft:conduit_attack_emitter",
    "special": "hiramekarei"
  },
  "naruto:kabutowari": {
    "id": "kabutowari",
    "maxSteps": 3,
    "window": 40,
    "names": [
      "Vung chùy phá thế",
      "Đập hất thiên",
      "PHÁ ĐỊA THIÊN CHÙY"
    ],
    "bonus": [
      0,
      2.2,
      6.0
    ],
    "kb": 1.18,
    "lift": 0.58,
    "sound": "random.anvil_land",
    "pitch": 0.85,
    "particle": "minecraft:knockback_roar_particle",
    "special": "kabutowari"
  },
  "naruto:hidan_scythe": {
    "id": "hidan_scythe",
    "maxSteps": 4,
    "window": 36,
    "names": [
      "Quét lưỡi liềm",
      "Móc kéo về!",
      "Quét thấp cắt chân",
      "LIÊM ĐOẠT 360°"
    ],
    "bonus": [
      0,
      1.2,
      2.0,
      4.8
    ],
    "kb": 1.18,
    "lift": 0.34,
    "sound": "mob.wither.shoot",
    "pitch": 1.35,
    "particle": "minecraft:basic_smoke_particle",
    "special": "hidan_scythe"
  },
  "naruto:gunbai": {
    "id": "gunbai",
    "maxSteps": 4,
    "window": 36,
    "names": [
      "Gạt chắn gió",
      "Hất lốc lên!",
      "Quạt ngang áp suất",
      "CUỒNG PHONG QUẠT"
    ],
    "bonus": [
      0,
      1.0,
      1.8,
      3.6
    ],
    "kb": 1.88,
    "lift": 0.42,
    "sound": "mob.enderdragon.flap",
    "pitch": 1.15,
    "particle": "minecraft:cloud",
    "special": "gunbai"
  },
  "naruto:kunai": {
    "id": "kunai",
    "maxSteps": 4,
    "window": 34,
    "names": [
      "Chém chéo nhanh",
      "Đâm cầm ngược",
      "Đá xoáy gạt",
      "XOAY PHI ĐOẢN"
    ],
    "bonus": [
      0,
      0.8,
      1.4,
      3.0
    ],
    "kb": 0.85,
    "lift": 0.22,
    "sound": "item.trident.throw",
    "pitch": 1.45,
    "particle": "minecraft:critical_hit_emitter",
    "special": "kunai"
  },
  "naruto:chakra_kunai": {
    "id": "chakra_kunai",
    "maxSteps": 5,
    "window": 34,
    "names": [
      "Phong nhận ngang",
      "Đâm khí cắt",
      "Chém đôi chân không",
      "Quét vòng gió sắc",
      "PHI YÊN TRẢM"
    ],
    "bonus": [
      0,
      0.9,
      1.5,
      2.2,
      4.5
    ],
    "kb": 1.02,
    "lift": 0.28,
    "sound": "mob.enderdragon.flap",
    "pitch": 1.7,
    "particle": "minecraft:crit",
    "special": "chakra_kunai"
  },
  "naruto:kunai_hiraishin": {
    "id": "kunai_hiraishin",
    "maxSteps": 5,
    "window": 36,
    "names": [
      "Chớp ngang khắc ấn",
      "Đâm ngược tốc biến",
      "Bật không đá cắt",
      "Xoay ấn 360°",
      "PHI LÔI NHỊ ĐOẠN"
    ],
    "bonus": [
      0,
      1.0,
      1.6,
      2.4,
      5.2
    ],
    "kb": 0.96,
    "lift": 0.28,
    "sound": "mob.endermen.portal",
    "pitch": 1.65,
    "particle": "minecraft:electric_spark_particle",
    "special": "kunai_hiraishin"
  }
};

const comboState = new Map();

export function resetPlayerCombo(playerId) {
  comboState.delete(playerId);
}

export function handleWeaponComboHit(attacker, victim, itemId) {
  const cfg = WEAPON_CFG[itemId];
  if (!cfg || !attacker || !victim) return 0;

  const now = system.currentTick;
  const prev = comboState.get(attacker.id);
  let step = 1;
  if (prev && prev.itemId === itemId && now - prev.tick <= cfg.window) {
    step = (prev.step % cfg.maxSteps) + 1;
  }
  comboState.set(attacker.id, { itemId, step, tick: now });

  const idx = step - 1;
  const stepName = cfg.names[idx] ?? `Đòn ${step}`;
  const dmgBonus = cfg.bonus[idx] ?? 0;
  const isFinisher = step === cfg.maxSteps;

  try {
    attacker.playAnimation(`animation.naruto_combat.${cfg.id}_c${step}`, { blendOutTime: 0.14 });
  } catch {
    // ignore animation API issues
  }

  try {
    if (dmgBonus > 0) {
      victim.applyDamage(dmgBonus, { cause: "entityAttack", damagingEntity: attacker });
    }

    const dx = victim.location.x - attacker.location.x;
    const dz = victim.location.z - attacker.location.z;
    const len = Math.max(0.01, Math.hypot(dx, dz));
    const nx = dx / len;
    const nz = dz / len;

    // Weapon-specific signature effects!
    switch (cfg.special) {
      case "samehada":
        restoreChakra(attacker, isFinisher ? 10 : step >= 2 ? 4 : 2);
        if (isFinisher) attacker.dimension.spawnParticle("minecraft:water_evaporation_bucket_emitter", victim.location);
        break;
      case "kubikiribocho":
        if (isFinisher) attacker.addEffect("regeneration", 80, { amplifier: 1, showParticles: true });
        break;
      case "shibuki":
        if (step === 3) {
          attacker.applyKnockback({ x: -nx * 0.65, z: -nz * 0.65 }, 0.25);
        }
        if (isFinisher) {
          victim.applyDamage(1.8, { cause: "entityExplosion", damagingEntity: attacker });
          attacker.dimension.spawnParticle("minecraft:large_explosion", victim.location);
          attacker.dimension.playSound("random.explode", victim.location, { volume: 0.75, pitch: 1.0 });
        }
        break;
      case "nuibari":
        if (step === 4) victim.addEffect("slowness", 45, { amplifier: 1, showParticles: false });
        break;
      case "bone_sword":
        if (isFinisher) victim.addEffect("weakness", 60, { amplifier: 0, showParticles: false });
        break;
      case "kiba_blade":
        attacker.dimension.spawnParticle("minecraft:electric_spark_particle", victim.location);
        if (isFinisher) victim.applyDamage(1.2, { cause: "lightning", damagingEntity: attacker });
        break;
      case "hiramekarei":
        if (isFinisher) {
          attacker.dimension.spawnParticle("minecraft:conduit_attack_emitter", victim.location);
          victim.applyKnockback({ x: nx * 1.45, z: nz * 1.45 }, 0.48);
        }
        break;
      case "hidan_scythe":
        if (step === 2) {
          victim.applyKnockback({ x: -nx * 0.9, z: -nz * 0.9 }, 0.25);
        }
        if (isFinisher) victim.addEffect("wither", 60, { amplifier: 0, showParticles: true });
        break;
      case "gunbai":
        if (step === 2) victim.applyKnockback({ x: nx * 0.5, z: nz * 0.5 }, 0.55);
        if (isFinisher) victim.applyKnockback({ x: nx * cfg.kb, z: nz * cfg.kb }, 0.46);
        break;
      case "chakra_kunai":
        if (isFinisher) attacker.dimension.spawnParticle("minecraft:wind_explosion_emitter", victim.location);
        break;
      case "kunai_hiraishin":
        if (isFinisher) {
          attacker.addEffect("speed", 60, { amplifier: 1, showParticles: false });
          attacker.dimension.spawnParticle("minecraft:totem_particle", attacker.location);
        }
        break;
      default:
        break;
    }

    if (isFinisher) {
      if (cfg.special !== "gunbai" && cfg.special !== "hiramekarei") {
        victim.applyKnockback({ x: nx * cfg.kb, z: nz * cfg.kb }, cfg.lift);
      }
      attacker.dimension.spawnParticle(cfg.particle, victim.location);
      attacker.dimension.playSound(cfg.sound, victim.location, { volume: 0.72, pitch: cfg.pitch });
      attacker.onScreenDisplay?.setActionBar(`§6Combo ${step}/${cfg.maxSteps} — ${stepName} (+${dmgBonus} dmg)`);
    } else if (step > 1) {
      attacker.dimension.spawnParticle(cfg.particle, victim.location);
      attacker.dimension.playSound(cfg.sound, attacker.location, { volume: 0.28, pitch: Math.min(2.0, cfg.pitch + step * 0.08) });
      attacker.onScreenDisplay?.setActionBar(`§eCombo ${step}/${cfg.maxSteps} — ${stepName} (+${dmgBonus} dmg)`);
    } else {
      attacker.onScreenDisplay?.setActionBar(`§fCombo 1/${cfg.maxSteps} — ${stepName}`);
    }
  } catch {
    // ignore runtime errors on removed entities
  }

  return step;
}

export function registerComboCleanup() {
  world.afterEvents.playerLeave?.subscribe((ev) => {
    resetPlayerCombo(ev.playerId);
  });
}
