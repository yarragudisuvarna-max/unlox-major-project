import { Therapist, SubscriptionTierConfig, Client } from "../models/index.js";

export async function seedTiers() {
  const tiers = [
    {name:"starter",caps:{activeClients:20},features:{advancedAnalytics:false,soapNotes:false,chat:true}},
    {name:"growth",caps:{activeClients:100},features:{advancedAnalytics:true,soapNotes:true,chat:true}},
    {name:"professional",caps:{activeClients:1000},features:{advancedAnalytics:true,soapNotes:true,chat:true}}
  ];
  for (const tier of tiers) await SubscriptionTierConfig.updateOne({name:tier.name},{$setOnInsert:tier},{upsert:true});
}
export async function canAccess(therapistId, featureKey) {
  const therapist=await Therapist.findById(therapistId);
  if(!therapist) return {allowed:false,reason:"Therapist not found"};
  const config=await SubscriptionTierConfig.findOne({name:therapist.tier});
  if(!config) return {allowed:false,reason:"Tier configuration missing"};
  if(featureKey==="activeClient") {
    const count=await Client.countDocuments({therapist:therapistId,status:"active"});
    return {allowed:count<config.caps.activeClients,reason:`Active client limit is ${config.caps.activeClients}`,limit:config.caps.activeClients,used:count};
  }
  const allowed=Boolean(config.features?.[featureKey]);
  return {allowed,reason:allowed?"Included in your plan":"Upgrade your plan to unlock this feature"};
}
