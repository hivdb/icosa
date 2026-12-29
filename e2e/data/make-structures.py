"""Synthetic C-alpha helices with the chains and residues the viewer asks for."""
import gzip, sys, numpy as np
import biotite.structure as struc
import biotite.structure.io.pdbx as pdbx
from mmtf.api.mmtf_writer import MMTFEncoder
def coords(n):
    r,rise,turn=2.3,1.5,np.radians(100); side=int(np.ceil(np.sqrt(n/24))); out=[]
    for i in range(n):
        col,k=divmod(i,24); z=(k if col%2==0 else 23-k)*rise
        gx,gy=divmod(col,side); gy=gy if gx%2==0 else side-1-gy
        out.append([gx*11+r*np.cos(k*turn), gy*11+r*np.sin(k*turn), z])
    return np.round(np.array(out),3)
out=sys.argv[1]
for name,(chain,start,end,center) in {'6M0J':('E',306,534,(-35.6,32.7,22.5)),'6VXX':('A',27,1147,(210,210,210))}.items():
    n=end-start+1; xyz=coords(n)
    # similar place as the real structure, which affects camera and fog
    xyz=np.round(xyz-(xyz.min(0)+xyz.max(0))/2+np.array(center),3)
    a=struc.AtomArray(n); a.coord=xyz.astype(np.float32); a.chain_id[:]=chain
    a.res_id=np.arange(start,end+1); a.res_name[:]='ALA'; a.atom_name[:]='CA'; a.element[:]='C'
    b=pdbx.BinaryCIFFile(); pdbx.set_structure(b,a,data_block=name); blk=b[name]; C=pdbx.BinaryCIFCategory
    blk['chem_comp']=C({'id':['ALA'],'type':['L-peptide linking']})
    blk['entity']=C({'id':['1'],'type':['polymer'],'pdbx_description':['synthetic']})
    blk['entity_poly']=C({'entity_id':['1'],'type':['polypeptide(L)'],'pdbx_strand_id':[chain]})
    b.write(f'{out}/{name}.bcif')
    e=MMTFEncoder(); e.init_structure(n,n,n,1,1,name)
    e.set_model_info(0,1); e.set_chain_info(chain,chain,n)
    for i in range(n):
        e.set_group_info('ALA',start+i,'\0','L-PEPTIDE LINKING',1,0,'A',i,-1)
        e.set_atom_info('CA',i+1,'\0',float(xyz[i][0]),float(xyz[i][1]),float(xyz[i][2]),1.0,0.0,'C',0)
    e.set_xtal_info('P 1',[90.0,90.0,40.0,90.0,90.0,90.0])
    e.set_header_info(1.0,1.0,1.0,'synthetic','2026-01-01','2026-01-01','THEORETICAL MODEL')
    e.set_entity_info([0],'A'*n,'synthetic','polymer')
    e.finalize_structure(); e.write_file(f'{out}/{name}.mmtf')
