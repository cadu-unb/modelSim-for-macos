/**
 * Side panel tabs. Before a simulation: Project is shown and sim is disabled; Library lists the
 * `work` units (entities with their architectures) with the compile status. After Run -All: sim
 * is selected by itself and shows the instance tree; choosing an instance there changes what the
 * Objects panel lists, the arrow closes the tree and a double-click adds the
 * signals of the instance to the wave. Objects has no instance tree of its own.
 */
import { click, script, waitFor, waitUntil } from './helpers.mjs'

const TABS = `[...document.querySelectorAll('.panel-project .side-tab')]`
const ACTIVE = `document.querySelector('.panel-project .side-tab.active')?.textContent`
const INSTANCES = `[...document.querySelectorAll('.panel-project .sim-tree .tree-item')]`
const OBJECTS = `[...document.querySelectorAll('.objects .obj')].map((o) => o.firstChild.textContent)`
const WAVES = `document.querySelectorAll('.wave-names .wave-name').length`

export default {
  name: 'side-tabs',
  cmds: [],
  js: script(`
    const submit = (text) => {
      const input = document.querySelector('.bottom form input')
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, text)
      input.dispatchEvent(new Event('input', { bubbles: true }))
      input.form.requestSubmit()
    }
    const dblclick = (el) => el.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, cancelable: true }))
    const tab = (label) => ${TABS}.find((t) => t.textContent === label)

    await ${waitFor('.panel-project .project .file')}
    const before = { tabs: ${TABS}.map((t) => t.textContent), active: ${ACTIVE}, simDisabled: tab('sim').disabled }

    tab('Library').click()
    await ${waitFor('.panel-project .library .lib-item')}
    const units = () => [...document.querySelectorAll('.panel-project .lib-item')].map((u) => [...u.classList].find((c) => c !== 'lib-item' && c !== 'sel') + ':' + u.querySelector('.fname').textContent + ':' + u.querySelector('.st').className.replace('st ', ''))
    const library = units()

    submit('run -all')
    await ${waitUntil(`${ACTIVE} === 'sim'`, 60000)}
    await ${waitFor('.panel-project .sim-tree .tree-item')}
    await ${waitFor('.wave-names .wave-name')}
    const instances = ${INSTANCES}.map((i) => i.textContent)
    const objectsHasTree = !!document.querySelector('.objects .tree-item, .objects .objects-tree')
    const topObjects = ${OBJECTS}

    // choose the inner instance: Objects follows it
    const child = ${INSTANCES}[1]
    child.click()
    await ${waitUntil(`${INSTANCES}[1].classList.contains('sel')`)}
    const childObjects = ${OBJECTS}

    // double-click adds the signals of the instance to the wave
    const wavesBefore = ${WAVES}
    dblclick(${INSTANCES}[1])
    await ${waitUntil(`${WAVES} > wavesBefore`)}
    const added = ${WAVES} - wavesBefore

    // the arrow of the top instance closes the tree
    document.querySelector('.panel-project .sim-tree .tree-item .tree-arrow').click()
    await ${waitUntil(`${INSTANCES}.length === 1`)}
    const collapsed = ${INSTANCES}.length
    document.querySelector('.panel-project .sim-tree .tree-item .tree-arrow').click()
    await ${waitUntil(`${INSTANCES}.length === instances.length`)}

    // after a compile the Library shows the units as compiled
    tab('Library').click()
    await ${waitFor('.panel-project .library .lib-item')}
    const compiled = units()

    tab('sim').click()
    await ${waitFor('.panel-project .sim-tree .tree-item')}
    return { before, library, instances, objectsHasTree, topObjects, childObjects, added, collapsed, compiled }
  `),
  expect: (text) => {
    const r = JSON.parse(text)
    return (
      r.before.tabs.join() === 'Project,Library,sim' &&
      r.before.active === 'Project' &&
      r.before.simDisabled &&
      r.library.join() === 'entity:counter:none,architecture:rtl:none,entity:counter_tb:none,architecture:sim:none' &&
      r.compiled.join() === 'entity:counter:ok,architecture:rtl:ok,entity:counter_tb:ok,architecture:sim:ok' &&
      r.instances.length >= 2 &&
      !r.objectsHasTree &&
      r.topObjects.length > 0 &&
      r.childObjects.length > 0 &&
      r.childObjects.join() !== r.topObjects.join() &&
      r.added === r.childObjects.length &&
      r.collapsed === 1
    )
  }
}
