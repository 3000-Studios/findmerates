
function fmt$(n){return '$'+n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});}
function num(id){var v=parseFloat(document.getElementById(id).value);return isNaN(v)?0:v;}
function pmt(principal, annualPct, years){var r=annualPct/100/12, n=Math.round(years*12);
  if(r===0) return principal/n; var f=Math.pow(1+r,n); return principal*r*f/(f-1);}
document.addEventListener('DOMContentLoaded',function(){
  var b;
  if(b=document.getElementById('btn-mortgage')) b.addEventListener('click',function(){
    var price=num('m-price'),down=num('m-down'),rate=num('m-rate'),years=num('m-years');
    var loan=Math.max(price-down,0), p=pmt(loan,rate,years), n=Math.round(years*12);
    var total=p*n, interest=total-loan;
    document.getElementById('out-mortgage').innerHTML=
      '<p>Loan amount: <strong>'+fmt$(loan)+'</strong></p>'+
      '<p class="big">'+fmt$(p)+' <span style="font-size:1rem">per month</span></p>'+
      '<p>Principal &amp; interest only — taxes, insurance and HOA are extra.</p>'+
      '<p>Total of '+n+' payments: <strong>'+fmt$(total)+'</strong> · Total interest: <strong>'+fmt$(interest)+'</strong></p>';
  });
  if(b=document.getElementById('btn-refi')) b.addEventListener('click',function(){
    var bal=num('r-bal'), oldR=num('r-old'), newR=num('r-new'), years=num('r-years'), costs=num('r-costs');
    var oldP=pmt(bal,oldR,years), newP=pmt(bal,newR,years), save=oldP-newP;
    var out='<p>Current payment: <strong>'+fmt$(oldP)+'</strong> · New payment: <strong>'+fmt$(newP)+'</strong></p>';
    if(save<=0){ out+='<p class="big">No monthly savings</p><p>At these numbers the new rate does not lower the payment on the same term — a refinance only helps if it also removes PMI, changes the term, or you hold a different balance.</p>'; }
    else{ var months=Math.ceil(costs/save);
      out+='<p>Monthly savings: <strong>'+fmt$(save)+'</strong></p><p class="big">Break-even: '+months+' month'+(months===1?'':'s')+'</p>'+
      '<p>Stay in the loan longer than the break-even and the refinance comes out ahead on payment savings alone. Interest over the full term: old '+fmt$(oldP*Math.round(years*12)-bal)+' vs new '+fmt$(newP*Math.round(years*12)-bal)+'.</p>'; }
    document.getElementById('out-refi').innerHTML=out;
  });
  if(b=document.getElementById('btn-save')) b.addEventListener('click',function(){
    var start=num('s-start'), monthly=num('s-monthly'), apy=num('s-apy'), years=num('s-years');
    var r=apy/100/12, n=Math.round(years*12), bal=start, contrib=0;
    for(var i=0;i<n;i++){ bal=bal*(1+r)+monthly; contrib+=monthly; }
    var interest=bal-start-contrib;
    document.getElementById('out-save').innerHTML=
      '<p class="big">'+fmt$(bal)+'</p>'+
      '<p>Your deposits: <strong>'+fmt$(start+contrib)+'</strong> · Interest earned: <strong>'+fmt$(interest)+'</strong></p>'+
      '<p>Assumes the APY stays fixed and interest compounds monthly. APY already reflects compounding; this models a typical monthly-credit account.</p>';
  });
  if(b=document.getElementById('btn-afford')) b.addEventListener('click',function(){
    var income=num('a-income'), debts=num('a-debts'), down=num('a-down'), rate=num('a-rate');
    var monthly=income/12, housing=monthly*0.28, totalCap=monthly*0.36;
    var room=Math.max(totalCap-debts,0), budget=Math.min(housing,room);
    var loan=0;
    if(budget>0 && rate>0){ var r=rate/100/12, n=360, f=Math.pow(1+r,n); loan=budget*(f-1)/(r*f); }
    else if(budget>0){ loan=budget*360; }
    document.getElementById('out-afford').innerHTML=
      '<p>28% housing guideline: <strong>'+fmt$(housing)+'/mo</strong> · 36% total-debt cap leaves <strong>'+fmt$(room)+'/mo</strong> for housing after your current debts.</p>'+
      '<p class="big">Loan ≈ '+fmt$(loan)+'</p>'+
      '<p>With '+fmt$(down)+' down, that points to a home price near <strong>'+fmt$(loan+down)+'</strong> — principal &amp; interest only. Taxes, insurance and HOA typically add 15–30% on top of the payment, so treat this as a ceiling, not a target.</p>';
  });
  if(b=document.getElementById('btn-debt')) b.addEventListener('click',function(){
    var bal=num('d-bal'), apr=num('d-apr'), pay=num('d-pay'), r=apr/100/12, months=0, interest=0, b0=bal;
    if(pay<=bal*r){ document.getElementById('out-debt').innerHTML='<p class="big">Payment too low</p><p>Your payment does not cover the monthly interest ('+fmt$(bal*r)+'). The balance would grow, not shrink — increase the payment above that line first.</p>'; return; }
    while(bal>0 && months<1200){ var i=bal*r; interest+=i; bal=bal+i-pay; months++; }
    document.getElementById('out-debt').innerHTML=
      '<p class="big">'+months+' months to debt-free</p>'+
      '<p>Total interest: <strong>'+fmt$(interest)+'</strong> on a '+fmt$(b0)+' balance paying '+fmt$(pay)+'/mo.</p>'+
      '<p>Every extra $50/month shortens the timeline and cuts interest — try it above.</p>';
  });
});
