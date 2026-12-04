/* eslint-disable react-hooks/set-state-in-effect */
import { useCallback, useEffect, useState } from 'react'
import { bookingApi } from '../api/client'
import PaymentHistoryTable, { money } from '../components/PaymentHistoryTable'

export default function StudentPaymentsPage() { return <Payments endpoint="/api/payments/student/me" title="My Payments" role="student" /> }
export function Payments({ endpoint, title, role }) {
 const [payments,setPayments]=useState([]), [loading,setLoading]=useState(true), [error,setError]=useState('')
 const load=useCallback(async()=>{setLoading(true);setError('');try { const {data}=await bookingApi.get(endpoint); setPayments(Array.isArray(data)?data:data.content||[]) } catch(e){setError(e.response?.data?.message||'We could not load payment history.')} finally{setLoading(false)}},[endpoint])
 useEffect(()=>{load()},[load]); const paid=payments.filter(p=>p.paymentStatus==='PAID').reduce((sum,p)=>sum+Number(p.amount||0),0)
 return <section className="mx-auto max-w-7xl"><div className="mb-6 flex flex-wrap items-end justify-between gap-3"><div><p className="m-0 text-sm font-semibold text-[#2563eb]">Payments</p><h1 className="m-0 text-3xl font-extrabold text-[#14244c]">{title}</h1></div><div className="rounded-xl bg-white px-5 py-3 shadow-sm"><span className="text-xs font-bold uppercase text-[#72829d]">Total paid</span><strong className="ml-3 text-lg text-[#177245]">{money(paid)}</strong></div></div>{loading?<State text="Loading payment history..."/>:error?<State text={error} retry={load}/>:payments.length===0?<State text="No payment records yet."/>:<PaymentHistoryTable payments={payments} role={role}/>}</section>
}
function State({text,retry}) { return <div className="rounded-xl border border-[#e0e9f7] bg-white p-10 text-center text-[#53637f]"><p>{text}</p>{retry&&<button className="rounded-lg bg-[#2563eb] px-4 py-2 text-sm font-bold text-white" onClick={retry}>Retry</button>}</div> }
