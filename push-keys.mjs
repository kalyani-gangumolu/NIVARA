import { generateKeyPairSync } from "node:crypto";
const {publicKey, privateKey} = generateKeyPairSync("ec", {namedCurve:"prime256v1"});
const {x,y} = publicKey.export({format:"jwk"});
console.log("PUSH_PUBLIC_KEY=" + Buffer.concat([Buffer.from([4]), Buffer.from(x,"base64url"), Buffer.from(y,"base64url")]).toString("base64url"));
console.log("PUSH_PRIVATE_KEY=" + privateKey.export({format:"der",type:"pkcs8"}).toString("base64"));
