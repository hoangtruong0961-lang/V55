const fetch = require("node-fetch");
fetch("https://ibb.co/Kc8bLGL0").then(r=>r.text()).then(t=>console.log(t.match(/https:\/\/i\.ibb\.co\/[^"]+/g)));
