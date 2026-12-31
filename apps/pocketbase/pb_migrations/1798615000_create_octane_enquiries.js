migrate((app) => {
 let existing;
 try { existing = app.findCollectionByNameOrId('octane_enquiries'); } catch (_) {}
 if (existing) return;
 const collection = new Collection({name:'octane_enquiries',type:'base',listRule:null,viewRule:null,createRule:'',updateRule:null,deleteRule:null,fields:[
 {name:'name',type:'text',required:true,max:120},
 {name:'email',type:'email',required:true},
 {name:'company',type:'text',max:200},
 {name:'website',type:'text',max:300},
 {name:'interest',type:'select',required:true,maxSelect:1,values:['Project quote','Agency partnership','General enquiry']},
 {name:'service',type:'text',max:150},
 {name:'message',type:'text',required:true,min:20,max:5000},
 {name:'consent',type:'bool',required:true},
 {name:'created',type:'autodate',onCreate:true,onUpdate:false},
 {name:'updated',type:'autodate',onCreate:true,onUpdate:true}
 ]});
 app.save(collection);
},(app)=>{app.delete(app.findCollectionByNameOrId('octane_enquiries'));});
