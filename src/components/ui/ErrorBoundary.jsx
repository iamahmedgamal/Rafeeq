import {Component} from 'react'
import {AlertTriangle,RotateCcw,Home} from 'lucide-react'
import {isStaleModuleError,reloadForNewBuild,hardReload} from '../../utils/chunkReload'

export default class ErrorBoundary extends Component{
  constructor(props){
    super(props)
    this.state={hasError:false,error:null}
  }
  static getDerivedStateFromError(error){
    return{hasError:true,error}
  }
  componentDidCatch(error){
    if(isStaleModuleError(error))reloadForNewBuild()
  }
  componentDidUpdate(prevProps){
    if(this.state.hasError&&prevProps.resetKey!==this.props.resetKey){
      this.setState({hasError:false,error:null})
    }
  }
  render(){
    if(this.state.hasError){
      const isEn=this.props.lang==='en'
      return <div className="mx-auto my-8 max-w-md rounded-3xl border border-rose-200 bg-white p-6 text-center shadow-sm dark:border-rose-900/50 dark:bg-night-2 space-y-4">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-rose-100 text-rose-600 dark:bg-rose-950/50 dark:text-rose-300">
          <AlertTriangle size={22}/>
        </div>
        <div className="space-y-1">
          <h3 className="text-sm font-extrabold text-nile dark:text-white">{isEn?'Something went wrong here':'حصل خطأ غير متوقع في القسم ده'}</h3>
          <p className="text-xs text-slate-500 dark:text-slate-300">{isStaleModuleError(this.state.error)?(isEn?'A new version was installed, so this section could not load. Reload to continue.':'نزل تحديث جديد والقسم ده ما اتحمّلش. حمّل الصفحة من جديد وكمّل.'):(isEn?'This section failed to load. Reload the page, and if it comes back, go home.':'القسم ده ما اتحمّلش. حدّث الصفحة، ولو رجع تاني ارجع للرئيسية.')}</p>
          {import.meta.env?.DEV&&this.state.error?.message&&!isStaleModuleError(this.state.error)&&<p className="mt-1 rounded-xl bg-rose-50 px-2.5 py-1 text-xs font-mono text-rose-700 dark:bg-rose-950/40 dark:text-rose-300" dir="ltr">{String(this.state.error.message).slice(0,180)}</p>}
        </div>
        <div className="flex justify-center gap-2">
          <button onClick={()=>isStaleModuleError(this.state.error)?hardReload():this.setState({hasError:false,error:null})} className="inline-flex items-center gap-1.5 rounded-2xl bg-brand px-4 py-2 text-xs font-bold text-white"><RotateCcw size={14}/>{isEn?'Retry':'إعادة المحاولة'}</button>
          {this.props.onHome&&<button onClick={()=>{this.setState({hasError:false,error:null});this.props.onHome()}} className="inline-flex items-center gap-1.5 rounded-2xl bg-slate-100 px-4 py-2 text-xs font-bold text-slate-700 dark:bg-night dark:text-slate-200"><Home size={14}/>{isEn?'Home':'الرئيسية'}</button>}
        </div>
      </div>
    }
    return this.props.children
  }
}
