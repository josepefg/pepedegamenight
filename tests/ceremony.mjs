import assert from 'node:assert/strict';
import {podium,move,formatValue} from '../docs/admin/ceremony-model.js?v=40.1';
const rows=[{rank:1,player:'A'},{rank:1,player:'B'},{rank:3,player:'C'},{rank:4,player:'D'}];assert.deepEqual(podium(rows).map(p=>[p.rank,p.rows.length]),[[1,2],[3,1]]);assert.deepEqual(podium([]),[]);assert.deepEqual(move(rows,0,1).map(r=>r.player),['B','A','C','D']);assert.equal(rows[0].player,'A');assert.equal(formatValue('winrate',.404),'40,4%');console.log('Cerimônia: empates, posições, ordem e formatação OK');
