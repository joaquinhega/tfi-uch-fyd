param([string]$EsperarOrigen = "")
. "$PSScriptRoot\comun.ps1"
Titulo "9. IA: recomendaciones 'se compra junto con' (Gemini, con reglas de asociación como respaldo)"

$teclado = IdArticulo $CodTeclado
$mouse = IdArticulo $CodMouse
$auriculares = IdArticulo $CodAuriculares
$ultimo = IdArticulo $CodUltimo

$r = Llamar GET "/stock/catalogo/$teclado/recomendaciones"
Verificar "Recomendaciones para $CodTeclado (200, de 1 a 3)" ($r.Status -eq 200 -and $r.Body.Count -gt 0 -and $r.Body.Count -le 3) "-> $($r.Status)"
foreach ($rec in $r.Body) {
  $detalle = if ($rec.origen -eq "gemini") { $rec.motivo } else { "confianza {0:P0}, lift {1}, {2} pedidos juntos" -f $rec.confianza, $rec.lift, $rec.veces }
  Paso ("[{0}] {1,-38} {2}" -f $rec.origen, $rec.nombre, $detalle)
}
Verificar "No se sugiere el mismo artículo" (-not ($teclado -in $r.Body.articulo_id))
if ($EsperarOrigen) {
  Verificar "Origen = $EsperarOrigen" ($r.Body[0].origen -eq $EsperarOrigen) "-> $($r.Body[0].origen)"
}

if ($EsperarOrigen -eq "reglas") {
  Verificar "La primera sugerencia es $CodMouse" ($r.Body[0].articulo_id -eq $mouse) "-> $($r.Body[0].nombre)"
  $r = Llamar GET "/stock/catalogo/$auriculares/recomendaciones"
  Paso "Para ${CodAuriculares}: $(($r.Body | ForEach-Object nombre) -join ', ')"
  Verificar "Sugiere $CodUltimo" ($ultimo -in $r.Body.articulo_id)
}

$r = Llamar GET "/stock/catalogo/999999/recomendaciones"
Verificar "Artículo inexistente -> 404" ($r.Status -eq 404) "-> $($r.Status)"

Resultado
