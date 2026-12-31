export async function submitEnquiry(payload: Record<string, unknown>) {
 const response=await fetch('/api/enquiry',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
 if(!response.ok) throw Object.assign(new Error('Unable to send your request'),{status:response.status});
 const data=await response.json();
 if(data.received!==true) throw new Error('Unable to confirm receipt');
}
