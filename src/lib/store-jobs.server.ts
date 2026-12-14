export async function runStoreJobs(tasks: Record<string,()=>Promise<unknown>>) {
 const entries=Object.entries(tasks);
 const results=await Promise.allSettled(entries.map(([,task])=>task()));
 return Object.fromEntries(results.map((r,i)=>[entries[i]![0],r.status==='fulfilled'?{ok:true,result:r.value}:{ok:false}]));
}
