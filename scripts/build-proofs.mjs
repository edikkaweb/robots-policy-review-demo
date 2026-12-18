import assert from 'node:assert/strict';
import {cp,readFile,mkdir,rm} from 'node:fs/promises';
import {review} from '../build/report.mjs';
import {inspectCapture} from '../build/capture.mjs';

const read = path => readFile('dist/examples/delivery/'+path,'utf8');
const before = await read('before.txt');
const goals = JSON.parse(await read('expectations.json'));
for (const [file,pass,pdf] of [['capture',5,'disallow'],['rule-change-capture',4,'allow']]) {
    const capture = await inspectCapture(JSON.parse(await read(file+'.json')));
    assert(capture.usable && capture.capture.synthetic && capture.capture.status===200);
    const {after,contentIdentical,decisionChanges} = await review(goals,capture.text,before);
    assert.equal(contentIdentical,false);
    assert.equal(decisionChanges,5-pass);
    assert.equal(after.summary.pass,pass);
    assert.equal(after.results.find(row=>row.case.id==='documents').decision,pdf);
}
await rm('pages',{recursive:true,force:true});
await mkdir('pages/assets',{recursive:true});
for (const name of ['.nojekyll','assets/icon.svg','assets/style.css','examples','schemas','catalogue.html','methode.html'])
    await cp('dist/'+name,'pages/'+name,{recursive:true});
for (const name of ['index.html','index-en.html','proof.css']) await cp('evidence/'+name,'pages/'+name);
for (const [file,lang,path] of [['index.html','fr','bibliotheque/comparaison-robots-txt'],['index-en.html','en','en/library/robots-txt-comparison']]) {
    const html = await readFile('pages/'+file,'utf8');
    assert(html.includes('<html lang="'+lang+'">'));
    assert.doesNotMatch(html,/<script\b|app\.js/i);
    for (const anchor of ['#experiment','#delivery','?scenario=7#review-evidence'])
        assert(html.includes('https://www.edikka.com/'+path+anchor+'"'));
    for (const file of ['before.txt','expectations.json','capture.json','rule-change-capture.json']) {
        const path='examples/delivery/'+file;
        assert(html.includes('href="'+path+'"'));
        assert.deepEqual(await readFile('pages/'+path),await readFile('examples/delivery/'+file));
    }
    for (const id of ['http','replay','contenu','atelier','demonstration','static-correction','limits'])
        assert(html.includes('id="'+id+'"'));
}
console.log('Verified both synthetic replays and both bilingual evidence pages.');
