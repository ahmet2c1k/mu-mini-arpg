import { S3E2_CONFIG } from "../data/s3e2.js";

export function renderAdmPanel(container, { gameState, renderer, notify, onRefresh }) {
  const p = gameState.state.player;
  container.innerHTML = `
    <div class="panel-card">
      <div><strong>Golden Invasion</strong><br><small>Boss'u hemen çağır</small></div>
      <button type="button" class="mini-btn" id="adm-inv">Başlat</button>
    </div>
    <div class="panel-card">
      <div><strong>+50 Stat & +3 Master</strong><br><small>Test için puan ekle</small></div>
      <button type="button" class="mini-btn" id="adm-pts">Ekle</button>
    </div>
    <div class="panel-card">
      <div><strong>Jewel Paketi</strong><br><small>+10 Bless / Soul / Chaos</small></div>
      <button type="button" class="mini-btn" id="adm-jewels">Ver</button>
    </div>
    <div class="panel-card">
      <div><strong>3. Kanat</strong><br><small>Aktif: ${p.wingId}</small></div>
      <button type="button" class="mini-btn" id="adm-wing">Değiştir</button>
    </div>
    <div class="panel-card">
      <div><strong>Kayıt Sıfırla</strong><br><small>localStorage temizle</small></div>
      <button type="button" class="mini-btn" id="adm-reset">Sıfırla</button>
    </div>
  `;

  container.querySelector("#adm-inv").onclick = () => {
    renderer.startInvasion();
    onRefresh();
  };

  container.querySelector("#adm-pts").onclick = () => {
    p.statPoints += 50;
    p.masterPoints += 3;
    gameState.save();
    notify("Stat ve Master puanları eklendi.", "success");
    onRefresh();
  };

  container.querySelector("#adm-jewels").onclick = () => {
    gameState.state.jewels.bless += 10;
    gameState.state.jewels.soul += 10;
    gameState.state.jewels.chaos += 10;
    gameState.save();
    notify("Jewel paketi eklendi.", "success");
    onRefresh();
  };

  container.querySelector("#adm-wing").onclick = () => {
    const keys = Object.keys(S3E2_CONFIG.wings3);
    const idx = keys.indexOf(p.wingId);
    p.wingId = keys[(idx + 1) % keys.length];
    gameState.recomputeDerived();
    gameState.save();
    notify(`Kanat değişti: ${p.wingId}`, "info");
    onRefresh();
  };

  container.querySelector("#adm-reset").onclick = () => {
    gameState.resetSave();
    notify("Kayıt sıfırlandı.", "warn");
    onRefresh();
  };
}
