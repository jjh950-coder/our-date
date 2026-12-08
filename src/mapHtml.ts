export type MapPoint = { id: string; name: string; label: string; x: number; y: number };

// 카카오 지도 JavaScript SDK로 핀을 찍는 HTML
export function mapHtml(jsKey: string, points: MapPoint[]) {
  // </script> 등으로 깨지지 않게 < 를 이스케이프
  const data = JSON.stringify(points).replace(/</g, '\\u003c');
  const key = encodeURIComponent(jsKey.trim());
  return `<!DOCTYPE html><html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<style>
html,body,#map{margin:0;padding:0;width:100%;height:100%;font-family:-apple-system,sans-serif}
.pin{background:#F2557A;color:#fff;font-size:12px;font-weight:700;padding:4px 8px;border-radius:12px;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,.25);transform:translateY(-44px)}
.pin small{display:block;font-weight:500;opacity:.9;font-size:10px}
#err{display:none;position:absolute;inset:0;padding:24px;background:#FFF7F8;color:#2B2B33;font-size:14px;line-height:1.5}
</style></head><body><div id="map"></div><div id="err"></div>
<script>
function post(m){ if(window.ReactNativeWebView){window.ReactNativeWebView.postMessage(m)} else {window.parent.postMessage(m,'*')} }
var points = ${data};
var failTimer = setTimeout(function(){ post('error:지도를 불러오지 못했어요'); }, 8000);
function esc(s){ return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]}); }
function start(){
  kakao.maps.load(function(){
    clearTimeout(failTimer);
    var center = points.length ? new kakao.maps.LatLng(points[0].y, points[0].x) : new kakao.maps.LatLng(36.4, 127.8);
    var map = new kakao.maps.Map(document.getElementById('map'), { center: center, level: points.length ? 5 : 13 });
    var bounds = new kakao.maps.LatLngBounds();
    points.forEach(function(p){
      var pos = new kakao.maps.LatLng(p.y, p.x);
      bounds.extend(pos);
      var marker = new kakao.maps.Marker({ position: pos, map: map });
      kakao.maps.event.addListener(marker, 'click', function(){ post('open:' + p.id); });
      var el = document.createElement('div');
      el.className = 'pin';
      el.innerHTML = esc(p.name) + '<small>' + esc(p.label) + '</small>';
      el.onclick = function(){ post('open:' + p.id); };
      new kakao.maps.CustomOverlay({ position: pos, content: el, map: map, yAnchor: 1, zIndex: 3 });
    });
    if (points.length > 1) map.setBounds(bounds, 40, 40, 40, 40);
    post('ready:' + points.length);
  });
}
</script>
<script src="https://dapi.kakao.com/v2/maps/sdk.js?appkey=${key}&autoload=false" onload="start()" onerror="post('error:지도 스크립트를 불러오지 못했어요')"></script>
</body></html>`;
}
