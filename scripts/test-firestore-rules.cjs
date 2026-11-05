const assert = require('node:assert/strict');
const base = 'http://127.0.0.1:8080/v1/projects/demo-string/databases/(default)/documents';
const payload = { aud: 'demo-string', iss: 'https://securetoken.google.com/demo-string', sub: 'user1', user_id: 'user1', iat: Math.floor(Date.now()/1000), exp: Math.floor(Date.now()/1000)+3600 };
const token = `${Buffer.from(JSON.stringify({alg:'none',typ:'JWT'})).toString('base64url')}.${Buffer.from(JSON.stringify(payload)).toString('base64url')}.`;
const fields = {name:{stringValue:'Jane'}, handle:{stringValue:'jane'}, bio:{stringValue:''}, location:{stringValue:''}, photoUrl:{stringValue:''}, photoPath:{stringValue:''}, followersCount:{integerValue:'0'}, followingCount:{integerValue:'0'}, postsCount:{integerValue:'0'}};
async function main() {
  const profile = await fetch(`${base}:commit`, {method:'POST',headers:{'Content-Type':'application/json', Authorization:`Bearer ${token}`},body:JSON.stringify({writes:[{update:{name:'projects/demo-string/databases/(default)/documents/users/user1', fields},updateTransforms:[{fieldPath:'createdAt',setToServerValue:'REQUEST_TIME'},{fieldPath:'updatedAt',setToServerValue:'REQUEST_TIME'}]}]})});
  assert.equal(profile.status,200,await profile.text());
  for (const [id, audience] of [['public','public'],['private','friends']]) {
    const seed = await fetch(`${base}/posts/${id}`, {method:'PATCH',headers:{'Content-Type':'application/json',Authorization:'Bearer owner'},body:JSON.stringify({fields:{audience:{stringValue:audience},text:{stringValue:id}}})});
    assert.equal(seed.status,200,await seed.text());
  }
  const pub = await fetch(`${base}/posts/public`); assert.equal(pub.status,200,await pub.text());
  const priv = await fetch(`${base}/posts/private`); assert.equal(priv.status,403,await priv.text());
  const admin = await fetch(`${base}/_aiUsage/user1`, {method:'PATCH',headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`},body:JSON.stringify({fields:{count:{integerValue:'0'}}})}); assert.equal(admin.status,403,await admin.text());
  console.log('PASS: valid profile create, public guest read, private guest denial, AI quota write denial');
}
main().catch(e => {console.error(e);process.exitCode=1});
