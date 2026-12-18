// Parse only the receiver-added authentication header from a trusted Gmail raw-message read.
// This parser does not establish the provenance of its input.
export function parseMonitorReceiverAuthentication(raw){
 if(typeof raw!=='string'||raw.length>2097152)return null;
 const end=raw.search(/\r?\n\r?\n/);if(end<0)return null;
 const lines=raw.slice(0,end).replace(/\r?\n[ \t]+/g,' ').split(/\r?\n/);
 const matches=lines.filter(x=>/^Authentication-Results:/i.test(x));
 if(matches.length!==1)return null;
 const parts=matches[0].slice(matches[0].indexOf(':')+1).split(';').map(x=>x.trim());
 if(parts.shift()!=='mx.google.com')return null;
 const spf=parts.filter(x=>/^spf=/i.test(x)),dmarc=parts.filter(x=>/^dmarc=/i.test(x)),dkim=parts.filter(x=>/^dkim=/i.test(x)&&/\bheader\.i=@tm\.openai\.com(?:\s|$)/i.test(x));
 if(spf.length!==1||dmarc.length!==1||dkim.length!==1)return null;
 if(!/^spf=pass(?:\s|$)/i.test(spf[0])||!/^dkim=pass(?:\s|$)/i.test(dkim[0])||!/^dmarc=pass(?:\s|$)/i.test(dmarc[0])||! /\bheader\.from=tm\.openai\.com(?:\s|$)/i.test(dmarc[0]))return null;
 return {receiver:'mx.google.com',spf:'pass',dkim:'pass',dkimDomain:'tm.openai.com',dmarc:'pass',fromDomain:'tm.openai.com'};
}
