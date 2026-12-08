// Ejecutar con Node y Playwright instalado (ver LEEME_ENTREGA).
import { createRequire } from 'node:module'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
const require = createRequire(import.meta.url)
const {chromium} = require(process.env.PLAYWRIGHT_PATH || 'playwright')
const url = process.env.FRONT_URL || 'http://localhost:5173'
const destino = resolve(process.env.CAPTURAS_DIR || 'capturas-e2e')
mkdirSync(destino,{recursive:true})
const evidencias = resolve(destino, '../evidencias')
mkdirSync(evidencias,{recursive:true})
const navegador = await chromium.launch()
const red = []
const paginas = {}
const sello = Date.now().toString().slice(-8)
async function pagina(rol) {
  const p = await navegador.newPage({viewport:{width:1440,height:1000},locale:'es-CL'})
  p.setDefaultTimeout(8500)
  p.on('dialog',d=>d.accept(d.type()==='prompt'?'Prueba funcional EFT':undefined))
  p.on('response',r=>{
    if (r.request().resourceType()==='fetch') red.push(`${rol} ${r.request().method()} ${new URL(r.url()).origin}${new URL(r.url()).pathname} ${r.status()}`)
  })
  await p.goto(url+'/login')
  await p.getByRole('button',{name:new RegExp('^'+rol,'i')}).click()
  await p.getByRole('button',{name:'Ingresar al portal'}).click()
  await p.getByRole('button',{name:'Cerrar sesión'}).waitFor()
  paginas[rol]=p
  return p
}
async function foto(p,nombre){
  await p.screenshot({path:resolve(destino,nombre+'.png'),animations:'disabled'})
  console.log(nombre)
}
async function accion(p,method,click){
  const [res] = await Promise.all([p.waitForResponse(r=>r.request().method()===method && r.url().includes('/api/tienda/') && !r.url().includes('/sesion/refresh')),click()])
  assert.ok(res.ok(),`${method} ${new URL(res.url()).pathname}: ${res.status()}`)
  return res.status()===204 ? null : res.json()
}
const specs=[
  {ruta:'/admin/componentes',nuevo:/registrar componente/i,pref:'componente',busca:'buscar-componente',campos:{codigo:'EFT'+sello,nombre:'Equipo '+sello,precio:'1000',stock:'5','stock-minimo':'1'},clave:'codigo',edita:'nombre',del:'Eliminar'},
  {ruta:'/admin/usuarios',nuevo:/nuevo usuario/i,pref:'usuario',busca:'buscar-usuario',campos:{nombre:'Usuario '+sello,email:`eft${sello}@example.test`,password:'DemoEft123!'},clave:'email',edita:'nombre',del:'Desactivar'},
  {ruta:'/clientes',nuevo:/nuevo cliente/i,pref:'cliente',busca:'buscar-cliente',campos:{empresa:'Empresa '+sello,contacto:'Contacto EFT',correo:`cli${sello}@example.test`},clave:'empresa',edita:'contacto',del:'Eliminar'},
  {ruta:'/admin/proyectos',nuevo:/nuevo proyecto/i,pref:'nuevo',busca:'buscar-proyecto',campos:{proyecto:'Proyecto '+sello},clave:'proyecto',edita:'descripcion',del:'Eliminar'}
]
async function mantenimiento(p,s){
  await p.goto(url+s.ruta)
  await p.getByRole('button',{name:s.nuevo}).first().click()
  if(s.pref==='componente'){
    await p.locator('form button[type=submit]').click()
    await p.locator('.alert-danger').waitFor()
    await foto(p,'validacion-componente')
  }
  for(const [campo,valor] of Object.entries(s.campos)) await p.locator(`#${s.pref}-${campo}`).fill(valor)
  if(s.pref==='nuevo') await p.locator('#nuevo-cliente').selectOption({index:1})
  await foto(p,'crear-'+s.pref)
  await accion(p,'POST',()=>p.locator('form button[type=submit]').click())
  await p.locator('#'+s.busca).fill(s.campos[s.clave])
  const fila = p.getByRole('row').filter({hasText:s.campos[s.clave]})
  await fila.getByRole('button',{name:'Editar'}).click()
  await p.locator(`#${s.pref}-${s.edita}`).fill('Actualizado '+sello)
  await foto(p,'editar-'+s.pref)
  await accion(p,'PUT',()=>p.locator('form button[type=submit]').click())
  await accion(p,'DELETE',()=>fila.getByRole('button',{name:s.del}).click())
  await p.locator('.alert-success').filter({hasText:/eliminad|desactivad/i}).waitFor()
  await foto(p,'baja-'+s.pref)
}
async function compra(p){
  await p.goto(url+'/catalogo')
  await p.getByRole('button',{name:'Agregar',exact:true}).first().click()
  await p.goto(url+'/carrito')
  await p.getByRole('heading',{name:'Preparar orden de compra'}).waitFor()
  await foto(p,'carrito')
  const pedido = await accion(p,'POST',()=>p.locator('button[type=submit]').click())
  await p.getByRole('heading',{name:'Orden de compra generada'}).waitFor()
  await foto(p,'confirmacion-venta')
  return pedido
}
async function verificarStock(p,codigo,etapa){
  await p.goto(url+'/admin/componentes')
  await p.locator('#buscar-componente').fill(codigo)
  const fila = p.getByRole('row').filter({hasText:codigo})
  const valor = parseInt(await fila.getByRole('cell').nth(5).innerText(),10)
  assert.ok(Number.isInteger(valor))
  await foto(p,'stock-'+etapa)
  console.log(`${codigo} · ${etapa}: ${valor} unidades`)
  return valor
}
try {
  const admin=await pagina('ADMIN')
  await admin.goto(url+'/')
  await admin.locator('h1').first().waitFor()
  await foto(admin,'inicio')
  for(const spec of specs) await mantenimiento(admin,spec)
  const cli=await pagina('CLIENTE')
  await cli.goto(url+'/pedidos')
  await cli.locator('article').first().waitFor()
  await cli.reload()
  await cli.locator('article').first().waitFor()
  await cli.getByRole('button',{name:'Cerrar sesión'}).waitFor()
  await foto(cli,'sesion-cliente-recargada')
  await cli.goto(url+'/admin/usuarios')
  await cli.getByRole('heading',{name:'Acceso restringido'}).waitFor()
  await foto(cli,'acceso-restringido')
  const tarjeta=(p,n)=>p.locator('article').filter({hasText:n})
  const {numeroOrden:temporal}=await compra(cli)
  await cli.goto(url+'/pedidos')
  await accion(cli,'DELETE',()=>tarjeta(cli,temporal).getByRole('button',{name:/Eliminar/}).click())
  const {numeroOrden:numero,detalles}=await compra(cli)
  const {codigo,cantidad}=detalles[0]
  const inicial=await verificarStock(admin,codigo,'inicial')
  await cli.goto(url+'/pedidos')
  const miPedido=tarjeta(cli,numero)
  await miPedido.getByRole('button',{name:/Editar/}).click()
  await miPedido.locator('textarea').fill('Validación navegador')
  await accion(cli,'PUT',()=>miPedido.getByRole('button',{name:/Guardar cambios/}).click())
  const ven=await pagina('VENDEDOR')
  await foto(ven,'panel-vendedor')
  await ven.goto(url+'/pedidos')
  for(const etiqueta of ['Aprobar','Marcar enviado','Marcar entregado']){
    await accion(ven,'PATCH',()=>tarjeta(ven,numero).getByRole('button',{name:etiqueta,exact:true}).click())
    await foto(ven,'estado-'+etiqueta.replace(' ','-'))
  }
  assert.equal(await verificarStock(admin,codigo,'descontado'),inicial-cantidad)
  await cli.reload()
  await accion(cli,'POST',()=>miPedido.getByRole('button',{name:/Solicitar devolución/}).click())
  await cli.getByText(`Devolución solicitada para ${numero}.`).waitFor()
  await foto(cli,'devolucion-solicitada')
  await ven.reload()
  const devolucion=ven.getByRole('row').filter({hasText:numero})
  await accion(ven,'PATCH',()=>devolucion.getByRole('button',{name:'Aprobar'}).click())
  await ven.locator('.alert-success').waitFor()
  await foto(ven,'devolucion-aprobada')
  assert.equal(await verificarStock(admin,codigo,'repuesto'),inicial)
  await ven.goto(url+'/admin/reportes')
  await ven.getByText('Total vendido',{exact:true}).waitFor()
  await foto(ven,'reporte-verificado')
  await cli.setViewportSize({width:390,height:844})
  await cli.goto(url+'/catalogo')
  await cli.getByRole('button',{name:'Agregar',exact:true}).first().waitFor()
  await foto(cli,'catalogo-movil')
  await accion(admin,'POST',()=>admin.getByRole('button',{name:'Cerrar sesión'}).click())
  await admin.goto(url+'/admin/usuarios')
  await admin.waitForURL('**/login')
  for(const linea of red) assert.ok(linea.includes(url+'/api/tienda/'),linea)
  console.log('OK: operaciones por interfaz, permisos, sesión y alias.')
} finally {
  writeFileSync(resolve(evidencias,'red-frontend.txt'),red.join('\n'))
  await navegador.close()
}
