import test from 'node:test';
import assert from 'node:assert/strict';
import {routeVerifiedBotIssue} from '../agent-handoff/bot-direct-route.mjs';

const repo = 'ansqhd5774-Choi/zgmini-pc-control';
const bot = 'github-actions[bot]';
const body = () => JSON.stringify({
  schema:'ZGMINI_AGENT_HANDOFF_V1', incidentId:'handoff-123456789abc',
  origin:{repository:'ansqhd5774-Choi/zgmini',issueNumber:1009,
    requestId:'pc-123456789abc',chatId:'chat-theme1',branch:'main',
    sourceSha:'a'.repeat(40),checkpoint:'COLLECT'},
  failure:{kind:'COMMON_CONTROLLER',code:'RUNNER_IMPORT_STOP',
    lastPass:'SOURCE_CHECKED',firstFail:'RUNTIME_IMPORT',
    fileRefs:['controller/engine.mjs'],evidenceIssueNumber:1009}
});
const prepared = () => ({state:'READY_TO_ENQUEUE',
  incidentId:'handoff-123456789abc',body:body()});

function fixture() {
  const created = {repository:repo,number:1200,
    user:{login:bot},title:'agent-handoff handoff-123456789abc',
    body:body(),labels:[{name:'agent-handoff'}]};
  const comments=[];
  let postCount=0, labelCount=0, failPostAfterWrite=false,
    failPostBeforeWrite=false, dropNextLabel=false;
  const io = {
    readIssue:async () => structuredClone(created),
    listHandoffs:async () => ({repository:repo,complete:true,
      issues:[structuredClone(created)]}),
    listIssueComments:async () => structuredClone(comments),
    postIssueComment:async (number, receipt) => {
      assert.equal(number,1200); postCount++;
      if(failPostBeforeWrite)throw Error('POST_NO_WRITE');
      comments.push({user:{login:bot},
        issue_url:'https://api.github.com/repos/'+repo+'/issues/'+number,
        body:receipt});
      if(failPostAfterWrite)throw Error('ACK_LOST');
    },
    addIssueLabel:async (number, label) => {
      assert.equal(number,1200); labelCount++;
      if(dropNextLabel){dropNextLabel=false;return;}
      created.labels.push({name:label});
    }
  };
  return {created, comments, io,
    get postCount(){return postCount;},get labelCount(){return labelCount;},
    losePostAfterWrite(){failPostAfterWrite=true;},
    losePostBeforeWrite(){failPostBeforeWrite=true;},
    loseNextLabel(){dropNextLabel=true;}
  };
}

test('bot-created incident is directly routed in isolated intake exactly once',async()=>{
  const f=fixture();
  const first=await routeVerifiedBotIssue(prepared(),1200,f.io);
  assert.equal(first.state,'ROUTE_RECORDED');
  assert.equal(first.marker,'HANDOFF_ROUTED');
  assert.equal(first.pcOperationalWrites,0);
  assert.equal(first.automaticPcRetries,0);
  assert.equal(first.automaticChatWakeups,0);
  const again=await routeVerifiedBotIssue(prepared(),1200,f.io);
  assert.equal(again.state,'ROUTE_REUSED');
  assert.equal(f.postCount,1);
  assert.equal(f.labelCount,1);
  assert.equal(f.comments.length,1);
  assert.equal(f.created.labels.filter(x=>x.name==='handoff-agent-pending').length,1);
});

test('closed historic bot incident refuses route before any receipt or label',async()=>{
  const f=fixture();
  f.created.state='closed';
  await assert.rejects(routeVerifiedBotIssue(prepared(),1200,f.io),
    /BOT_ISSUE_CLOSED_STOP/);
  assert.equal(f.postCount,0);
  assert.equal(f.labelCount,0);
});

test('closed after a verified receipt refuses the pending-agent state label',async()=>{
  const f=fixture();let reads=0;
  const original=f.io.readIssue;
  f.io.readIssue=async number=>{
    if(++reads===2)f.created.state='closed';
    return original(number);
  };
  await assert.rejects(routeVerifiedBotIssue(prepared(),1200,f.io),
    /BOT_ISSUE_CLOSED_STOP/);
  assert.equal(f.postCount,1);
  assert.equal(f.labelCount,0);
  assert.equal(f.created.state,'closed');
});

test('wrong origin, changed title or body cannot be routed',async()=>{
  for(const alter of [
    f=>{f.created.user.login='ansqhd5774-Choi';},
    f=>{f.created.body='{}';},
    f=>{f.created.title='untrusted';},
    f=>{f.created.labels=[];},
    f=>{f.created.repository='untrusted/repo';}
  ]){
    const f=fixture();alter(f);
    await assert.rejects(routeVerifiedBotIssue(prepared(),1200,f.io),
      /BOT_ISSUE_READBACK_STOP/);
    assert.equal(f.postCount,0);assert.equal(f.labelCount,0);
  }
});

test('bot receipt bound to a different issue cannot authorize reuse',async()=>{
  const f=fixture();
  await routeVerifiedBotIssue(prepared(),1200,f.io);
  assert.equal(f.comments.length,1);
  f.comments[0].issue_url='https://api.github.com/repos/'+repo+'/issues/1199';
  await assert.rejects(routeVerifiedBotIssue(prepared(),1200,f.io),
    /ROUTE_RECEIPT_CONFLICT_STOP/);
  assert.equal(f.postCount,1);
  assert.equal(f.labelCount,1);
});

test('ambiguous comment POST acknowledges readback without duplicate',async()=>{
  const f=fixture();f.losePostAfterWrite();
  await routeVerifiedBotIssue(prepared(),1200,f.io);
  assert.equal(f.postCount,1);assert.equal(f.comments.length,1);
  assert.equal(f.labelCount,1);
});

test('missing comment proof stops before label',async()=>{
  const f=fixture();f.losePostBeforeWrite();
  await assert.rejects(routeVerifiedBotIssue(prepared(),1200,f.io),
    /COMMENT_POST_OUTCOME_UNKNOWN/);
  assert.equal(f.labelCount,0);
});


test('label POST acknowledgement lost after GitHub write is recovered without another POST',async()=>{
  const f=fixture();const original=f.io.addIssueLabel;
  f.io.addIssueLabel=async(number,label)=>{
    await original(number,label);
    throw Error('LABEL_POST_ACK_LOST_AFTER_WRITE');
  };
  const result=await routeVerifiedBotIssue(prepared(),1200,f.io);
  assert.equal(result.state,'ROUTE_RECORDED');
  assert.equal(f.postCount,1);assert.equal(f.labelCount,1);
  assert.equal(f.created.labels.filter(x=>x.name==='handoff-agent-pending').length,1);
  const resumed=await routeVerifiedBotIssue(prepared(),1200,f.io);
  assert.equal(resumed.state,'ROUTE_REUSED');
  assert.equal(f.postCount,1);assert.equal(f.labelCount,1);
});

test('label POST rejection before GitHub write does not fabricate routing success',async()=>{
  const f=fixture();const original=f.io.addIssueLabel;let attempts=0;
  f.io.addIssueLabel=async(number,label)=>{
    attempts++;
    if(attempts===1)throw Error('LABEL_POST_NO_WRITE');
    return original(number,label);
  };
  await assert.rejects(routeVerifiedBotIssue(prepared(),1200,f.io),
    /LABEL_POST_OUTCOME_UNKNOWN/);
  assert.equal(f.postCount,1);assert.equal(attempts,1);
  assert.equal(f.created.labels.some(x=>x.name==='handoff-agent-pending'),false);
  const resumed=await routeVerifiedBotIssue(prepared(),1200,f.io);
  assert.equal(resumed.state,'ROUTE_REUSED');
  assert.equal(f.postCount,1);assert.equal(attempts,2);assert.equal(f.labelCount,1);
});

test('lost label POST acknowledgment with competing duplicate state refuses routing',async()=>{
  const f=fixture();
  f.io.addIssueLabel=async(number,label)=>{
    assert.equal(number,1200);
    f.created.labels.push({name:label},{name:'handoff-duplicate'});
    throw Error('LABEL_POST_ACK_LOST_CONFLICT');
  };
  await assert.rejects(routeVerifiedBotIssue(prepared(),1200,f.io),
    /ROUTE_LABEL_CONFLICT_STOP/);
  assert.equal(f.postCount,1);
  assert.equal(f.comments.length,1);
});

test('label readback failure preserves comment and resumes only missing label',async()=>{
  const f=fixture();f.loseNextLabel();
  await assert.rejects(routeVerifiedBotIssue(prepared(),1200,f.io),
    /LABEL_READBACK_STOP/);
  assert.equal(f.postCount,1);
  await routeVerifiedBotIssue(prepared(),1200,f.io);
  assert.equal(f.postCount,1);assert.equal(f.labelCount,2);
  assert.equal(f.comments.length,1);
});

test('unbounded or incomplete handoff inventory is fail-closed',async()=>{
  const f=fixture();f.io.listHandoffs=async()=>({repository:repo,complete:false,issues:[]});
  await assert.rejects(routeVerifiedBotIssue(prepared(),1200,f.io),
    /INVENTORY_INCOMPLETE/);
  assert.equal(f.postCount,0);
});

test('base handoff label lost between reads prevents a false routed success',async()=>{
  const f=fixture();let reads=0;
  const read=f.io.readIssue;
  f.io.readIssue=async number=>{
    const issue=await read(number);
    if(++reads>=2)issue.labels=issue.labels.filter(x=>x.name!=='agent-handoff');
    return issue;
  };
  await assert.rejects(routeVerifiedBotIssue(prepared(),1200,f.io),/ISSUE_DRIFT_STOP/);
  assert.equal(f.postCount,1);
  assert.equal(f.labelCount,0);
});

test('title changed while applying state label fails final readback',async()=>{
  const f=fixture();
  f.io.addIssueLabel=async(number,label)=>{
    assert.equal(number,1200);
    f.created.labels.push({name:label});
    f.created.title='untrusted';
  };
  await assert.rejects(routeVerifiedBotIssue(prepared(),1200,f.io),/LABEL_READBACK_STOP/);
  assert.equal(f.postCount,1);
  assert.equal(f.comments.length,1);
});

test('base handoff label lost while applying state label fails final readback',async()=>{
  const f=fixture();
  f.io.addIssueLabel=async(number,label)=>{
    f.created.labels.push({name:label});
    f.created.labels=f.created.labels.filter(x=>x.name!=='agent-handoff');
  };
  await assert.rejects(routeVerifiedBotIssue(prepared(),1200,f.io),/LABEL_READBACK_STOP/);
  assert.equal(f.postCount,1);
});

test('conflicting bot route receipt is evidence drift, not permission to append another',async()=>{
  const f=fixture();
  f.comments.push({user:{login:bot},
    body:'HANDOFF_ROUTED\nincidentId: handoff-other\nfingerprint: stale'});
  await assert.rejects(routeVerifiedBotIssue(prepared(),1200,f.io),
    /ROUTE_RECEIPT_CONFLICT_STOP/);
  assert.equal(f.postCount,0);
  assert.equal(f.labelCount,0);
  assert.equal(f.comments.length,1);
});

test('conflicting duplicate marker cannot be upgraded to a pending route',async()=>{
  const f=fixture();
  f.comments.push({user:{login:bot},
    body:'HANDOFF_DUPLICATE_REUSED\nfingerprint: other'});
  await assert.rejects(routeVerifiedBotIssue(prepared(),1200,f.io),
    /ROUTE_RECEIPT_CONFLICT_STOP/);
  assert.equal(f.postCount,0);
  assert.equal(f.labelCount,0);
});

test('duplicate exact bot route receipts do not count as single verified return',async()=>{
  const f=fixture();
  await routeVerifiedBotIssue(prepared(),1200,f.io);
  f.comments.push(structuredClone(f.comments[0]));
  await assert.rejects(routeVerifiedBotIssue(prepared(),1200,f.io),
    /ROUTE_RECEIPT_CONFLICT_STOP/);
  assert.equal(f.postCount,1);
  assert.equal(f.labelCount,1);
});

test('untrusted user marker is ignored and does not block authorized bot routing',async()=>{
  const f=fixture();
  f.comments.push({user:{login:'untrusted-user'},
    body:'HANDOFF_ROUTED\nincidentId: invented'});
  const r=await routeVerifiedBotIssue(prepared(),1200,f.io);
  assert.equal(r.state,'ROUTE_RECORDED');
  assert.equal(f.postCount,1);
  assert.equal(f.labelCount,1);
  assert.equal(f.comments.length,2);
});

test('pending route refuses an already-duplicate Issue without writing a receipt',async()=>{
  const f=fixture();
  f.created.labels.push({name:'handoff-duplicate'});
  await assert.rejects(routeVerifiedBotIssue(prepared(),1200,f.io),
    /ROUTE_LABEL_CONFLICT_STOP/);
  assert.equal(f.postCount,0);
  assert.equal(f.labelCount,0);
});

test('duplicate route refuses an Issue already marked for specialist repair',async()=>{
  const f=fixture();
  f.created.labels.push({name:'handoff-agent-pending'});
  f.io.listHandoffs=async()=>({repository:repo,complete:true,
    issues:[{...structuredClone(f.created),number:1199},
      structuredClone(f.created)]});
  await assert.rejects(routeVerifiedBotIssue(prepared(),1200,f.io),
    /ROUTE_LABEL_CONFLICT_STOP/);
  assert.equal(f.postCount,0);
  assert.equal(f.labelCount,0);
});

test('conflicting label observed after a valid receipt stops before adding a pending label',async()=>{
  const f=fixture();
  const read=f.io.readIssue;
  let reads=0;
  f.io.readIssue=async number=>{
    if(++reads===2)f.created.labels.push({name:'handoff-duplicate'});
    return read(number);
  };
  await assert.rejects(routeVerifiedBotIssue(prepared(),1200,f.io),
    /ROUTE_LABEL_CONFLICT_STOP/);
  assert.equal(f.postCount,1);
  assert.equal(f.labelCount,0);
});

test('opposite label introduced during label update cannot report successful routing',async()=>{
  const f=fixture();
  f.io.addIssueLabel=async(number,label)=>{
    assert.equal(number,1200);
    f.created.labels.push({name:label},{name:'handoff-duplicate'});
  };
  await assert.rejects(routeVerifiedBotIssue(prepared(),1200,f.io),
    /ROUTE_LABEL_CONFLICT_STOP/);
  assert.equal(f.postCount,1);
  assert.equal(f.comments.length,1);
});

test('isolated bot routing ignores earlier labeled pull requests in the Issue inventory',async()=>{
  const f=fixture();
  const prior={...structuredClone(f.created),number:1199,
    user:{login:'ansqhd5774-Choi'},
    pull_request:{url:'https://api.github.com/repos/ansqhd5774-Choi/zgmini-pc-control/pulls/1199'}};
  f.io.listHandoffs=async()=>({repository:repo,complete:true,
    issues:[prior,structuredClone(f.created)]});
  const result=await routeVerifiedBotIssue(prepared(),1200,f.io);
  assert.equal(result.marker,'HANDOFF_ROUTED');
  assert.equal(f.postCount,1);
  assert.equal(f.created.labels.some(label=>label.name==='handoff-agent-pending'),true);
});

test('verified 650-Issue inventory keeps duplicate routing protection',async()=>{
  const f=fixture();
  const earlier=Array.from({length:649},(_,i)=>({
    repository:repo,number:10+i,user:{login:'ansqhd5774-Choi'},
    body:'invalid-other-incident',labels:[{name:'agent-handoff'}]
  }));
  f.io.listHandoffs=async()=>({repository:repo,complete:true,
    issues:[...earlier,structuredClone(f.created)]});
  const result=await routeVerifiedBotIssue(prepared(),1200,f.io);
  assert.equal(result.state,'ROUTE_RECORDED');
  assert.equal(f.postCount,1);
});


test('lost comment and label ACK each require exactly one authenticated post-write readback',async()=>{
 const f=fixture();f.losePostAfterWrite();
 const read=f.io.readIssue,comments=f.io.listIssueComments,add=f.io.addIssueLabel;
 let commentReadbacks=0,labelReadbacks=0;
 f.io.listIssueComments=async n=>{if(f.postCount)commentReadbacks++;return comments(n)};
 f.io.readIssue=async n=>{if(f.labelCount)labelReadbacks++;return read(n)};
 f.io.addIssueLabel=async(n,label)=>{await add(n,label);throw Error('ACK_LOST')};
 const result=await routeVerifiedBotIssue(prepared(),1200,f.io);
 assert.equal(result.state,'ROUTE_RECORDED');
 assert.equal(commentReadbacks,1);assert.equal(labelReadbacks,1);
 assert.equal(f.postCount,1);assert.equal(f.labelCount,1);
 assert.equal(result.pcOperationalWrites,0);assert.equal(result.automaticPcRetries,0);
});

test('acknowledged writes still require one independent readback for each effect',async()=>{
 const f=fixture();const read=f.io.readIssue,comments=f.io.listIssueComments;
 let commentReadbacks=0,labelReadbacks=0;
 f.io.listIssueComments=async n=>{if(f.postCount)commentReadbacks++;return comments(n)};
 f.io.readIssue=async n=>{if(f.labelCount)labelReadbacks++;return read(n)};
 assert.equal((await routeVerifiedBotIssue(prepared(),1200,f.io)).state,'ROUTE_RECORDED');
 assert.equal(commentReadbacks,1);assert.equal(labelReadbacks,1);
});
