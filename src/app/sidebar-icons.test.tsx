import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {describe,expect,it} from 'vitest'
import {sidebarIcons} from './sidebar-icons'
import {WorkspaceIcon} from '../components/ui/WorkspaceIcon'

describe('workspace navigation icons',()=>{
 it('uses a distinct symbol for every current sidebar destination',()=>{
   expect(new Set(Object.values(sidebarIcons)).size).toBe(Object.values(sidebarIcons).length)
 })
 it('renders each icon using the same stroke size and viewBox',()=>{
   const symbols=Object.values(sidebarIcons).map(name=>renderToStaticMarkup(createElement(WorkspaceIcon,{name})))
   expect(new Set(symbols).size).toBe(symbols.length)
   for(const svg of symbols){
     expect(svg).toContain('viewBox="0 0 24 24"')
     expect(svg).toContain('stroke-width="1.6"')
     expect(svg).toContain('aria-hidden="true"')
   }
 })
 it('includes the first Marketplace tool and catalogue destinations',()=>{
   expect(sidebarIcons['/app/tools/security-sentinel']).toBe('shield-alert')
   expect(sidebarIcons['/app/marketplace']).toBe('store')
 })
 it('keeps the existing workspace destinations',()=>{
   const paths=Object.keys(sidebarIcons)
   expect(paths).toContain('/app/records')
   expect(paths).toContain('/app/knowledge-risks')
   expect(paths).toContain('/app/role-record')
   expect(paths).toContain('/app/integrations')
 })
})
