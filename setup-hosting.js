const { execSync } = require('child_process');

const GCLOUD_PATH = 'C:\\Users\\kimii\\AppData\\Local\\Google\\Cloud SDK\\google-cloud-sdk\\bin\\gcloud.cmd';
const PROJECT_ID = 'finlog-6e038';

function getAccessToken() {
  return execSync(`"${GCLOUD_PATH}" auth print-access-token`, {
    encoding: 'utf8'
  }).trim();
}

async function apiRequest(url, method = 'GET', body = null, token = '') {
  const headers = {
    Authorization: `Bearer ${token}`,
    'x-goog-user-project': PROJECT_ID,
    'Content-Type': 'application/json'
  };
  const opts = { method, headers };
  if (body !== null) {
    opts.body = JSON.stringify(body);
  }
  const res = await fetch(url, opts);
  const text = await res.text();
  let json = {};
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text };
  }
  return { ok: res.ok, status: res.status, data: json };
}

async function main() {
  const token = getAccessToken();

  // Delete finlog-kr secondary site so only ourfinlog.web.app exists
  const delRes = await apiRequest(
    `https://firebasehosting.googleapis.com/v1beta1/projects/${PROJECT_ID}/sites/finlog-kr`,
    'DELETE',
    null,
    token
  );
  console.log(`Delete finlog-kr status: ${delRes.status}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
