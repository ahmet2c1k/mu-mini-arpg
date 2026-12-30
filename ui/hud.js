import { S3E2_CONFIG } from "../data/s3e2.js";
import { GameState } from "../engine/game-state.js";
import { CombatSystem } from "../engine/combat.js";
import { InputController } from "../engine/input.js";
import { GameRenderer } from "../engine/renderer.js";
import { NotificationLayer } from "./notifications.js";
import { renderAdmPanel } from "./adm-panel.js";

const gameState = new GameState();
const notifyLayer = new NotificationLayer(document.getElementById("toast-layer"));
const notify = (msg, lvl) => notifyLayer.push(msg, lvl);

const combat = new CombatSystem(gameState);
const input = new InputController(
  document.getElementById("joystick"),
  document.getElementById("joystick-knob")
);

let renderer;
let activeTab = null;

const drawerEl = document.getElementById("drawer");
const drawerTitleEl = document.getElementById("drawer-title");
const drawerBodyEl = document.getElementById("drawer-body");

function syncHud() {
  const s = gameState.state;
  const p = s.player;
  const inv = s.invasion;

  document.getElementById("hud-lvl").textContent = `Lv.${p.level}`;
  const sec = Math.max(0, Math.ceil(inv.timer));
  const mm = String(Math.floor(sec / 60)).padStart(2, "0");
  const ss = String(sec % 60).padStart(2, "0");
  document.getElementById("hud-inv-label").textContent = inv.active ? "INVASION AKTİF" : "INVASION";
  document.getElementById("hud-inv-timer").textContent = `${mm}:${ss}`;
  document.querySelector(".inv-box").classList.toggle("active", inv.active);

  const bossBar = document.getElementById("boss-bar");
  if (inv.active && inv.bossAlive && inv.bossMaxHp > 0) {
    bossBar.classList.remove("hidden");
    const pct = Math.max(0, Math.round((inv.bossHp / inv.bossMaxHp) * 100));
    document.getElementById("boss-pct").textContent = `%${pct}`;
    document.getElementById("boss-fill").style.width = `${pct}%`;
  } else {
    bossBar.classList.add("hidden");
  }

  document.getElementById("bar-hp").style.width = `${Math.min(100, (p.hp / p.maxHp) * 100)}%`;
  document.getElementById("bar-mp").style.width = `${Math.min(100, (p.mp / p.maxMp) * 100)}%`;
  document.getElementById("bar-exp").style.width = `${Math.min(100, (p.exp / p.expNext) * 100)}%`;

  document.getElementById("txt-hp").textContent = `${Math.round(p.hp)}/${p.maxHp}`;
  document.getElementById("txt-mp").textContent = `${Math.round(p.mp)}/${p.maxMp}`;
  document.getElementById("txt-zen").textContent = `${p.zen}z`;

  document.getElementById("hp-pot-cnt").textContent = p.hpPotions;
  document.getElementById("mp-pot-cnt").textContent = p.mpPotions;
  document.getElementById("btn-auto").classList.toggle("on", s.settings.autoHelper);
}

function renderDrawer() {
  if (!activeTab) {
    drawerEl.classList.add("hidden");
    return;
  }
  drawerEl.classList.remove("hidden");

  if (activeTab === "adm") {
    drawerTitleEl.textContent = "ADM Panel";
    renderAdmPanel(drawerBodyEl, {
      gameState,
      renderer,
      notify,
      onRefresh: () => {
        syncHud();
        renderDrawer();
      }
    });
    return;
  }

  if (activeTab === "jewel") {
    drawerTitleEl.textContent = "Jewel Yükseltme (+0 → +13)";
    const j = gameState.state.jewels;
    const w = gameState.state.equipped.weapon;
    const a = gameState.state.equipped.armor;
    drawerBodyEl.innerHTML = `
      <div class="panel-card">
        <span>Bless: ${j.bless} | Soul: ${j.soul} | Chaos: ${j.chaos}</span>
      </div>
      <div class="panel-card">
        <div><strong>${w.name} +${w.level}</strong></div>
        <button type="button" class="mini-btn" id="up-w">Bas</button>
      </div>
      <div class="panel-card">
        <div><strong>${a.name} +${a.level}</strong></div>
        <button type="button" class="mini-btn" id="up-a">Bas</button>
      </div>
    `;
    drawerBodyEl.querySelector("#up-w").onclick = () => {
      const res = gameState.upgradeItem("weapon");
      notify(res.msg, res.success ? "success" : "warn");
      syncHud();
      renderDrawer();
    };
    drawerBodyEl.querySelector("#up-a").onclick = () => {
      const res = gameState.upgradeItem("armor");
      notify(res.msg, res.success ? "success" : "warn");
      syncHud();
      renderDrawer();
    };
    return;
  }

  if (activeTab === "socket") {
    drawerTitleEl.textContent = "Socket Yuvaları (Silah Slot 0)";
    const w = gameState.state.equipped.weapon;
    drawerBodyEl.innerHTML = Object.values(S3E2_CONFIG.sockets)
      .map(
        (sock) => `
          <div class="panel-card">
            <div><strong>${sock.name}</strong><br><small>${sock.costZen}z</small></div>
            <button type="button" class="mini-btn" data-sock="${sock.id}">Tak</button>
          </div>
        `
      )
      .join("");
    drawerBodyEl.querySelectorAll("[data-sock]").forEach((btn) => {
      btn.onclick = () => {
        const res = gameState.insertSocket("weapon", 0, btn.dataset.sock);
        notify(res.msg, res.ok ? "success" : "warn");
        syncHud();
        renderDrawer();
      };
    });
    return;
  }

  if (activeTab === "master") {
    drawerTitleEl.textContent = `Master Tree (Puan: ${gameState.state.player.masterPoints})`;
    drawerBodyEl.innerHTML = Object.values(S3E2_CONFIG.masterTree)
      .map((branch) => {
        const rank = gameState.state.master[branch.id] || 0;
        return `
          <div class="panel-card">
            <div><strong>${branch.name} (${rank}/${branch.maxRank})</strong><br><small>${branch.desc}</small></div>
            <button type="button" class="mini-btn" data-m="${branch.id}">+</button>
          </div>
        `;
      })
      .join("");
    drawerBodyEl.querySelectorAll("[data-m]").forEach((btn) => {
      btn.onclick = () => {
        if (gameState.upgradeMaster(btn.dataset.m)) {
          notify("Master dalı yükseltildi.", "success");
          syncHud();
          renderDrawer();
        }
      };
    });
    return;
  }

  if (activeTab === "stat") {
    const p = gameState.state.player;
    const d = gameState.derived;
    drawerTitleEl.textContent = `Statlar (Puan: ${p.statPoints})`;
    drawerBodyEl.innerHTML = `
      <div class="panel-card"><span>ATK: ${d.atk} | DEF: ${d.def} | Crit: %${Math.round(d.critPct * 100)}</span></div>
      ${["str", "agi", "vit", "ene"]
        .map(
          (k) => `
            <div class="panel-card">
              <span>${k.toUpperCase()}: ${p[k]}</span>
              <button type="button" class="mini-btn" data-stat="${k}">+1</button>
            </div>
          `
        )
        .join("")}
    `;
    drawerBodyEl.querySelectorAll("[data-stat]").forEach((btn) => {
      btn.onclick = () => {
        if (gameState.spendStat(btn.dataset.stat)) {
          syncHud();
          renderDrawer();
        }
      };
    });
  }
}

renderer = new GameRenderer(
  document.getElementById("game-canvas"),
  gameState,
  combat,
  input,
  syncHud,
  notify
);

for (const skillId of ["slash", "twistingSlash", "deathStab", "ragefulBlow"]) {
  document.getElementById(`skill-${skillId}`).onclick = () => {
    combat.castSkill(skillId, renderer.mobs, (mob) => renderer.handleMobDeath(mob));
    syncHud();
  };
}

document.getElementById("btn-hp-pot").onclick = () => {
  const p = gameState.state.player;
  if (p.hpPotions > 0 && p.hp < p.maxHp) {
    p.hpPotions -= 1;
    p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.45));
    syncHud();
  }
};

document.getElementById("btn-mp-pot").onclick = () => {
  const p = gameState.state.player;
  if (p.mpPotions > 0 && p.mp < p.maxMp) {
    p.mpPotions -= 1;
    p.mp = Math.min(p.maxMp, p.mp + Math.round(p.maxMp * 0.5));
    syncHud();
  }
};

document.getElementById("btn-auto").onclick = () => {
  gameState.state.settings.autoHelper = !gameState.state.settings.autoHelper;
  gameState.save();
  syncHud();
};

document.getElementById("btn-adm").onclick = () => {
  activeTab = activeTab === "adm" ? null : "adm";
  renderDrawer();
};

document.getElementById("drawer-close").onclick = () => {
  activeTab = null;
  renderDrawer();
};

document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.onclick = () => {
    const tab = btn.dataset.tab;
    activeTab = activeTab === tab ? null : tab;
    renderDrawer();
  };
});

syncHud();
renderer.start();
