import { db, collection, getDocs } from './firebase.js';

const NAME_FIELDS=['name','Nombre','nombre'];
const el=id=>document.getElementById(id);
const tbl=el('tbl'), tbody=el('tbody'), statusEl=el('status');
const sumConfirmedEl=el('sumConfirmed'), sumAssignedEl=el('sumAssigned'), sumUsedEl=el('sumUsed');
const searchInput=el('search'), onlyConfirmedChk=el('onlyConfirmed'), refreshBtn=el('refreshBtn'), exportBtn=el('exportBtn');

let allRows=[];

const toNum=v=>{const n=Number(v??0);return Number.isFinite(n)?n:0};
const pickName=d=>{for(const k of NAME_FIELDS) if(d?.[k]) return String(d[k]); return '—'};
function pickTicketsTotal(d){const c=toNum(d?.ticketsTotal);if(c>0)return c;return toNum(d?.Boletos)||toNum(d?.boletos);}
function escapeHTML(s){return String(s).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));}

async function load(){
  statusEl.classList.remove('hidden'); tbl.classList.add('hidden'); statusEl.textContent='Cargando…';
  try{
    const snap=await getDocs(collection(db,'invitados'));
    const rows=[]; let sumAssigned=0,sumConfirmed=0,sumUsed=0;
    snap.forEach(ds=>{
      const d=ds.data(), name=pickName(d), assigned=pickTicketsTotal(d), confirmed=toNum(d?.rsvpCount), used=toNum(d?.ticketsUsed);
      const available=Math.max(0, assigned - confirmed - used);
      rows.push({name,assigned,confirmed,used,available});
      sumAssigned+=assigned; sumConfirmed+=confirmed; sumUsed+=used;
    });
    rows.sort((a,b)=>a.name.localeCompare(b.name,'es',{sensitivity:'base'}));
    allRows=rows; render();
    sumAssignedEl.textContent=String(sumAssigned); sumConfirmedEl.textContent=String(sumConfirmed); sumUsedEl.textContent=String(sumUsed);
    statusEl.classList.add('hidden'); tbl.classList.remove('hidden');
  }catch(e){ console.error(e); statusEl.textContent='No se pudo cargar.'; }
}
function applyFilters(rows){
  const q=(searchInput.value||'').toLowerCase().trim(); const only=onlyConfirmedChk.checked;
  return rows.filter(r=>{ if (only && r.confirmed<=0) return false; if (!q) return true; return r.name.toLowerCase().includes(q); });
}
function render(){
  const rows=applyFilters(allRows);
  tbody.innerHTML = rows.map(r=>`
    <tr>
      <td>${escapeHTML(r.name)}</td>
      <td>${r.assigned}</td>
      <td>${r.confirmed}</td>
      <td>${r.used}</td>
      <td>${r.available}</td>
    </tr>
  `).join('') || `<tr><td colspan="5" style="text-align:center;opacity:.7;padding:16px">Sin resultados</td></tr>`;
}
function exportCSV(){
  const rows=applyFilters(allRows);
  const header=['Familia','Asignados','Confirmados','Leidos','Disponibles'];
  const data=[header,...rows.map(r=>[r.name,r.assigned,r.confirmed,r.used,r.available])];
  const totalConfirmados = rows.reduce((a,b)=>a+b.confirmed,0);
  data.push(['','','Total confirmados',totalConfirmados,'']);
  const csv=data.map(a=>a.map(x=>{const s=String(x??'');return /[",\n]/.test(s)?`"${s.replace(/"/g,'""')}"`:s}).join(',')).join('\n');
  const blob=new Blob([csv],{type:'text/csv;charset=utf-8;'}); const url=URL.createObjectURL(blob);
  const a=document.createElement('a'); a.href=url; a.download='invitados.csv'; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
}
refreshBtn?.addEventListener('click',load); exportBtn?.addEventListener('click',exportCSV);
searchInput?.addEventListener('input',render); onlyConfirmedChk?.addEventListener('change',render);
load();
