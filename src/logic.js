export const step=(at,now)=>now>at+3?{missed:at+1,at}:{missed:null,at:Math.max(at,now)};
export const goodAudio=r=>r?.status===200&&typeof r.data==="string"&&r.data.length>=1000&&/^(SUQz|\/\/)/.test(r.data);
