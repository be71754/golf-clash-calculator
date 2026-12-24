"""Run against a local static server using Playwright and system Chromium."""
import json,os,tempfile
from playwright.sync_api import sync_playwright
url=os.getenv('CALCULATOR_URL','http://127.0.0.1:8175/')
with sync_playwright() as pw, tempfile.TemporaryDirectory() as profile:
 def launch():
  return pw.chromium.launch_persistent_context(profile,executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'],accept_downloads=True)
 ctx=launch(); page=ctx.pages[0]; errors=[]
 page.on('pageerror',lambda exc:errors.append(str(exc)))
 page.on('response',lambda r:errors.append(str(r.status)+' '+r.url) if r.status>=400 else None)
 page.goto(url);page.wait_for_selector('#rows tr')
 for width,height in [(320,568),(390,844),(768,1024),(1440,900)]:
  page.set_viewport_size(dict(width=width,height=height))
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), (width,page.evaluate('document.documentElement.scrollWidth'))
  assert page.locator('#rows tr').count()==7
 def change(id,value):page.locator('#'+id).fill(str(value))
 before=page.locator('#rows td:nth-child(6)').all_text_contents()
 change('wind',19)
 after=page.locator('#rows td:nth-child(6)').all_text_contents()
 assert all(a!=b for a,b in zip(before,after))
 assert page.locator('#dial button').count()==32
 for i,b in enumerate(page.locator('#dial button').all()):
  b.click();assert float(page.locator('#angle').input_value())==11.25*i
 for b in page.locator('#quick button').all():
  b.click();assert int(page.locator('#elevation').input_value())==int(b.inner_text().strip('%'))
 for angle,direction,spin in [(0,'Tailwind','0 bars'),(90,'Crosswind →','Left'),
                              (180,'Headwind','0 bars'),(270,'Crosswind ←','Right')]:
  page.locator('#dial button').nth(int(angle/11.25)).click()
  assert page.locator('#windDirection').inner_text()==direction
  assert page.locator('#landingSpin').inner_text().startswith(spin)
 for angle,top_back,side in [(0,'B','0'),(90,'0','L'),(45,'B','L'),(180,'T','0'),(270,'0','R')]:
  change('angle',angle)
  for row in page.locator('#rows tr').all():
   assert row.locator('td').nth(8).inner_text().endswith(top_back)
   assert row.locator('td').nth(9).inner_text().endswith(side)
 change('angle',45.5);page.locator('#ball').select_option('5')
 for id in ['distance','elevation']:
  el=page.locator('#'+id);el.focus();el.press('Home');el.press('ArrowRight')
 change('yards',271);assert page.locator('#pct').inner_text()!='100%'
 page.get_by_role('button',name='Bag 2',exact=True).click();page.locator('#edit').click()
 page.get_by_label('Club',exact=True).select_option('2');page.get_by_label('Level',exact=True).select_option('0')
 assert page.get_by_label('Accuracy',exact=True).get_attribute('placeholder')=='0'
 page.get_by_label('Accuracy',exact=True).fill('100');page.locator('#save').click()
 page.locator('#settings').click();page.get_by_label('Dynamic ring sizes').uncheck();page.locator('#save').click()
 change('wind',10);change('yards',240);change('elevation',0);change('angle',90);assert page.locator('#total').inner_text()=='10 left'
 page.locator('#settings').click()
 with page.expect_download() as dl:page.get_by_text('Export backup',exact=True).click()
 backup=dl.value.path();page.get_by_label('Import backup',exact=False).set_input_files(backup)
 page.wait_for_function('navigator.serviceWorker.controller !== null');ctx.close()
 ctx=launch();page=ctx.pages[0];page.goto(url);page.wait_for_selector('#rows tr')
 assert page.locator('#bags .active').inner_text()=='Bag 2' and 'Extra Mile' in page.locator('#selected').inner_text()
 ctx.set_offline(True);page.reload();page.wait_for_selector('#rows tr');change('wind',5);assert page.locator('#total').inner_text()=='5 left'
 for row in page.locator('#rows tr').all():row.click()
 # Check three independent perk slots and final-value overrides while offline.
 page.locator('#rows tr').first.click()
 page.locator('#edit').click();page.get_by_label('Accuracy',exact=True).fill('110');page.locator('#save').click()
 assert float(page.locator('#total').inner_text().split()[0])>5
 page.locator('#perks').click()
 for i in range(3):
  page.get_by_label('Perk slot').select_option(str(i))
  page.get_by_label('Perk name').fill('Slot '+str(i))
  page.get_by_label('Accuracy',exact=True).fill('35')
 page.locator('#save').click()
 assert page.locator('#perks').inner_text()=='Perks 3/3'
 page.locator('#edit').click();acc=page.get_by_label('Accuracy',exact=True)
 assert acc.input_value()=='110' and acc.get_attribute('placeholder')=='105'
 acc.fill('');page.locator('#save').click();page.reload();page.wait_for_selector('#rows tr')
 page.locator('#edit').click();assert page.get_by_label('Accuracy',exact=True).get_attribute('placeholder')=='105'
 page.locator('#close').click();page.get_by_role('button',name='Bag 1',exact=True).click()
 assert page.locator('#perks').inner_text()=='Perks 0/3'
 # Reset operates on shot inputs and keeps saved equipment and settings.
 page.get_by_role('button',name='Bag 2',exact=True).click()
 change('wind',12)
 change('angle',45)
 page.locator('#quick button').last.click()
 page.locator('#ball').select_option('3')
 page.locator('#distance').press('Home')
 change('yards',225)
 change('remaining',20)
 saved=lambda:page.evaluate("JSON.parse(localStorage.getItem('fairway-v1'))")
 before=saved()
 page.get_by_role('button',name='Reset shot',exact=True).click()
 after=saved()
 assert [after[k] for k in ['wind','angle','elevation','ball','pct']]==[0,0,0,0,100]
 assert page.locator('#remaining').input_value()=='' and page.locator('#total').inner_text()=='0'
 assert page.locator('#yards').input_value()=='220'
 assert after['settings']==before['settings'] and after['bag']==before['bag'] and after['key']==before['key']
 for key in ['drivers','woods','longirons','shortirons','wedges','roughirons','sandwedges']:
  before['bags'][1][key]['yards']=None
 assert before['bags']==after['bags']
 # Both experiments condense to five columns. Challenge equipment stays independent.
 page.locator('#baselineMode').select_option('full')
 assert page.locator('#rows tr').first.locator('td').count()==5
 assert page.locator('#accuracyValue').inner_text()=='105'
 page.locator('#accuracy').press('Home')
 page.locator('#resetAccuracy').click()
 assert page.locator('#accuracyValue').inner_text()=='105'
 bag_snapshot=saved()['bags']
 page.locator('#baselineMode').select_option('challenge')
 assert page.locator('#bags').is_hidden() and page.locator('#perks').is_hidden()
 page.locator('#edit').click()
 page.get_by_label('Club',exact=True).select_option(index=2)
 page.locator('#save').click()
 page.locator('#accuracy').press('Home')
 change('wind',10)
 page.locator('#accuracy').press('ArrowRight')
 assert page.locator('#accuracyValue').inner_text()=='1'
 assert saved()['bags']==bag_snapshot
 challenge_name=page.locator('#selected').inner_text()
 page.reload();page.wait_for_selector('#rows tr')
 assert page.locator('#baselineMode').input_value()=='challenge'
 assert page.locator('#selected').inner_text()==challenge_name
 assert page.locator('#accuracyValue').inner_text()=='1'
 page.locator('#baselineMode').select_option('standard')
 assert page.locator('#rows tr').first.locator('td').count()==10
 assert saved()['bags']==bag_snapshot
 for mode in ['standard','full','challenge']:
  page.locator('#baselineMode').select_option(mode)
  change('wind',10);change('angle',90);change('elevation',0)
  flat=page.locator('#total').inner_text()
  for grade,direction in [(5,'tee'),(-5,'hole')]:
   change('elevation',grade)
   assert page.locator('#total').inner_text()==flat
   assert page.locator('#elevationMove').inner_text().endswith(direction)
   assert page.locator('#rows small').count()>0
  change('elevation',0)
  assert page.locator('#elevationMove').inner_text()=='2. Long · 0'
 page.locator('#baselineMode').select_option('carryDrift')
 assert page.locator('#rows tr').first.locator('td').count()==10
 page.locator('#settings').click()
 page.get_by_label('Use club ring-width calibration in Carry & Drift').uncheck()
 page.locator('#save').click()
 change('wind',10);change('angle',90);change('yards',120)
 assert '5.28 yd' in page.locator('#metrics').inner_text()
 assert page.locator('#total').inner_text().endswith('left')
 page.locator('#settings').click()
 page.get_by_label('Crosswind drift · % per mph').fill('2')
 page.locator('#save').click()
 assert '12 yd' in page.locator('#metrics').inner_text()
 page.reload();page.wait_for_selector('#rows tr')
 assert page.locator('#baselineMode').input_value()=='carryDrift'
 assert '12 yd' in page.locator('#metrics').inner_text()
 # Legacy elevation remains available in its original mode but never seeds Fresh.
 page.locator('#baselineMode').select_option('standard')
 change('elevation',12)
 legacy=saved()
 legacy.pop('freshElevation',None)
 legacy['settings'].pop('geometricCarryPercent',None)
 legacy['settings']['secondaryCurl']={'rolloutPercent':32,'bouncePercent':55,'yardsPerUnit':1.5}
 page.locator('#settings').click()
 page.get_by_label('Import backup',exact=False).set_input_files({
  'name':'legacy.json','mimeType':'application/json','buffer':json.dumps(legacy).encode()
 })
 page.locator('#dialog').wait_for(state='hidden')
 page.locator('#baselineMode').select_option('fresh')
 fresh_elevation=page.locator('#freshElevation')
 assert fresh_elevation.input_value()=='0'
 change('wind',10)
 change('angle',90)
 assert page.locator('#unadjustedArrow').evaluate('(arrow) => arrow.style.transform')=='rotate(270deg)'
 assert page.locator('#singleArrow').evaluate('(arrow) => arrow.style.transform')=='rotate(270deg)'
 page.locator('#freshElevationUp').click()
 assert page.locator('#singleArrow').evaluate('(arrow) => arrow.style.transform')!='rotate(270deg)'
 assert page.locator('#unadjustedArrow').evaluate('(arrow) => arrow.style.transform')=='rotate(270deg)'
 page.locator('#freshElevationReset').click()
 assert [fresh_elevation.get_attribute(n) for n in ['min','max','step']]==['-50','50','0.5']
 fresh_elevation.press('End')
 page.locator('#freshElevationUp').click()
 assert fresh_elevation.input_value()=='50'
 page.reload();page.wait_for_selector('#rows tr')
 assert fresh_elevation.input_value()=='50'
 fresh_elevation.press('ArrowLeft')
 assert fresh_elevation.input_value()=='49.5'
 fresh_elevation.press('Home')
 page.locator('#freshElevationDown').click()
 assert fresh_elevation.input_value()=='-50'
 page.locator('#freshElevationReset').click()
 assert page.locator('#elevationControl').is_hidden()
 change('wind',0)
 page.locator('#freshElevationUp').click()
 assert fresh_elevation.input_value()=='0.5'
 assert page.locator('#elevationMove').inner_text().endswith('tee')
 page.locator('#freshBreakdown summary').click()
 details=page.locator('#freshMetrics').inner_text()
 for label in ['Geometric carry coefficient','Flat baseline after dynamic sizing',
               'Headwind correction to geometric carry','Incremental rings vs flat']:
  assert label in details
 page.locator('#freshElevationReset').click()
 page.locator('#freshElevationDown').click()
 assert fresh_elevation.input_value()=='-0.5'
 assert page.locator('#elevationMove').inner_text().endswith('hole')
 page.locator('#settings').click()
 assert page.get_by_label('Fresh total rollout · %').input_value()=='32'
 assert page.get_by_label('Fresh first bounce allocation · % of rollout').input_value()=='55'
 assert page.get_by_label('Fresh forward velocity factor').input_value()=='1'
 assert page.get_by_label('Fresh curl conversion · rings per unit').input_value()=='1'
 page.get_by_text('Reset Fresh spin and curl settings',exact=True).click()
 page.get_by_label('Fresh geometric carry coefficient · %').fill('50')
 page.locator('#save').click()
 page.reload();page.wait_for_selector('#rows tr')
 assert fresh_elevation.input_value()=='-0.5'
 assert saved()['settings']['geometricCarryPercent']==50
 assert saved()['bags']==legacy['bags']
 page.locator('#baselineMode').select_option('standard')
 assert page.locator('#elevation').input_value()=='12'
 page.locator('#baselineMode').select_option('fresh')
 page.set_viewport_size({'width':375,'height':812})
 page.locator('#freshElevationReset').click()
 change('wind',10);change('angle',90)
 pull=page.locator('#singleMove').inner_text()
 curl=page.locator('#requiredCurl')
 original=curl.inner_text()
 assert original.endswith('LEFT')
 page.locator('#secondaryCurl summary').click()
 assert 'Secondary airborne wind deviation' in page.locator('#curlMetrics').inner_text()
 for width in [320,375,768,1440]:
  page.set_viewport_size({'width':width,'height':812})
  assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), width
 page.set_viewport_size({'width':375,'height':812})
 page.locator('#settings').click()
 page.get_by_label('Fresh curl conversion · rings per unit').fill('2')
 page.locator('#save').click()
 assert page.locator('#singleMove').inner_text()==pull
 assert abs(float(curl.inner_text().split()[0])*2-float(original.split()[0]))<.02
 page.reload();page.wait_for_selector('#rows tr')
 assert saved()['settings']['secondaryCurl']['curlRingsPerUnit']==2
 page.locator('#settings').click()
 page.get_by_text('Reset Fresh spin and curl settings',exact=True).click()
 page.locator('#save').click()
 assert curl.inner_text()==original
 assert page.locator('#legacySpin').is_hidden()
 method=page.locator('#secondaryMethod')
 method.select_option('sidespin')
 assert curl.inner_text()=='0.00 NONE'
 assert page.locator('#requiredSide').inner_text().endswith('left')
 change('appliedSide',0)
 assert float(page.locator('#curlMetrics dt:text-is("Remaining lateral error") + dd').text_content().split()[0])>0
 method.select_option('combined')
 assert curl.inner_text()==original
 change('appliedSide',5)
 page.locator('#flipAppliedSide').click()
 assert curl.inner_text().endswith('RIGHT')
 assert page.locator('#singleMove').inner_text()==pull
 page.reload();page.wait_for_selector('#rows tr')
 assert method.input_value()=='combined' and page.locator('#appliedSide').input_value()=='-5'
 change('angle',0)
 assert page.locator('#requiredSpin').inner_text().endswith('backspin')
 change('appliedSpin',0)
 page.locator('#secondaryCurl summary').click()
 assert float(page.locator('#curlMetrics dt:text-is("Remaining longitudinal error") + dd').text_content().split()[0])>0
 method.select_option('curl')
 change('wind',10)
 change('angle',270)
 assert curl.inner_text()==original.replace('LEFT','RIGHT')
 change('wind',0)
 assert curl.inner_text()=='0.00 NONE'
 page.locator('#baselineMode').select_option('standard')
 assert page.locator('#secondaryCurl').is_hidden() and page.locator('#legacySpin').is_visible()
 mode=page.locator('#baselineMode')
 mode.select_option('fresh')
 change('wind',10);change('angle',22.5)
 original_pull=page.locator('#singleMove').inner_text()
 original_spin=page.locator('#requiredSpin').inner_text()
 original_curl=curl.inner_text()
 mode.select_option('fresh2')
 assert page.locator('#secondaryCurl').is_visible()
 assert page.locator('#singleMove').inner_text()!=original_pull
 assert page.locator('#requiredSpin').inner_text()!=original_spin
 assert curl.inner_text()!=original_curl
 assert page.locator('#unadjustedArrow').evaluate('(arrow) => arrow.style.transform')=='rotate(198.435deg)'
 assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
 page.reload();page.wait_for_selector('#rows tr')
 assert mode.input_value()=='fresh2'
 fresh2_pull=page.locator('#singleMove').inner_text()
 fresh2_curl=curl.inner_text()
 mode.select_option('fresh3')
 assert page.locator('#singleMove').inner_text()!=fresh2_pull
 assert curl.inner_text()==fresh2_curl
 assert 'Adjusted aim along shot line' in page.locator('#freshMetrics').text_content()
 page.reload();page.wait_for_selector('#rows tr')
 assert mode.input_value()=='fresh3'
 mode.select_option('fresh')
 assert page.locator('#singleMove').inner_text()==original_pull
 page.locator('#baselineMode').select_option('fresh4')
 assert page.locator("#carry4").input_value()=="10"
 page.locator("#carry4Off").click()
 assert page.locator("#head4").input_value()=="1.3"
 page.locator("#head4Down").click();page.reload();page.wait_for_selector("#rows tr")
 assert page.locator("#head4").input_value()=="1.25"
 assert page.locator("#carry4").input_value()=="0"
 page.locator("#carry4Default").click()
 page.locator("#head4Off").click()
 start=page.locator('#freshPullStart')
 assert start.is_visible()
 assert start.input_value()=='bullseye'
 bullseye=page.locator('#singleMove').inner_text()
 change('appliedSpin',4)
 total=page.locator('#singleMove').inner_text()
 assert 'Total pull with spin' in total
 assert page.locator('#spinPullTotal').inner_text()==total
 change('appliedSpin',0)
 assert page.locator('#singleMove').inner_text()==bullseye
 page.locator("#baselineMode").select_option("fresh5")
 assert page.locator("#singleMove").inner_text()==bullseye
 change("appliedSpin",-9)
 assert page.locator("#singleMove").inner_text()!=bullseye
 page.locator("#settings").click()
 rate=page.get_by_label("Fresh 5 · Backspin tailwind %")
 rate.fill("4.25"); page.locator("#save").click(); page.reload()
 assert page.locator("#baselineMode").input_value()=="fresh5"
 page.locator("#settings").click(); assert rate.input_value()=="4.25"
 page.get_by_text("Reset Fresh 5 calibration").click(); assert rate.input_value()=="3"
 page.locator("#save").click(); change("appliedSpin",0)
 page.locator("#baselineMode").select_option("fresh4")
 start.select_option('yellow-edge')
 assert page.locator('#singleMove').inner_text()!=bullseye
 page.reload()
 assert start.input_value()=='yellow-edge'
 page.locator('#baselineMode').select_option('fresh')
 assert start.is_hidden()
 assert page.locator('#singleMove').inner_text()==original_pull
 assert page.locator('#requiredSpin').inner_text()==original_spin
 assert curl.inner_text()==original_curl
 mode.select_option('standard')
 offset=page.locator('#ringOffset')
 offset.fill('+15')
 assert 'minimum' in page.locator('#ringOffsetStatus').inner_text()
 plus=float(page.locator('#yards').input_value())
 offset.fill('−15')
 assert 'full distance' in page.locator('#ringOffsetStatus').inner_text()
 minus=float(page.locator('#yards').input_value())
 assert plus!=minus
 page.locator('#ball').select_option('5')
 assert float(page.locator('#yards').input_value())>minus
 page.reload();page.wait_for_selector('#rows tr')
 assert offset.input_value()=='-15'
 change('yards',200)
 assert offset.input_value()==''
 assert not errors,errors
 print('PASS: four viewports, recalculation, all directions and elevation presets, sliders, angle, power, manual yards, accuracy override, coordinated spin/curl, calibration migration, export/import, bag persistence, offline reload and edits, page errors/assets.')
 ctx.close()
