/**
 *@NApiVersion 2.1
 *@NScriptType MapReduceScript
 *@NModuleScope Public
 */
 define([`N/search`, `N/runtime`, `N/transaction`, `N/config`],

 function (search, runtime, transaction, config) {
 
    const proceso = `PTLY - Letras Anulacion Letra Deudores (MR)`;

     let getInputData = () => {

        const proceso = `PTLY - Letras Anulacion Letra Deudores - getInputData`;
         
         let dataProcesar = [];
 
         log.audit(proceso, `GetInputData - INICIO`);
 
         try
         {
             let data = getTransactionsVoid();
 
             if (data.length > 0)
             {
                 dataProcesar = data;
             }
             else
             {
                 log.error(proceso, `No se encontró información de transacciones a procesar`);
             }
 
             log.audit(proceso,`Cantidad de registros a procesar: ${dataProcesar.length} - Data a procesar: ${JSON.stringify(dataProcesar)}`);
 
             log.debug(proceso, `GetInputData - FIN`);

             return dataProcesar;
         }
         catch(err)
         {
             log.error(proceso, `Excepción: ${JSON.stringify(err)}`);
             return null;
         }
     }
   
     let map = (context) => {
 
         const proceso = `PTLY - Letras Anulacion Letra Deudores - Map`;
 
         log.debug(proceso, `Map - INICIO`);
 
         try
         {
             let result = JSON.parse(context.value);
             log.debug(proceso, `Map - Datos a procesar: ${JSON.stringify(result)}`);
 
             if (!isEmpty(result))
             {
                let key = `${result.idLog}${result.idLogDet}`;
                context.write(key, JSON.stringify(result));
             }
         }
         catch (e)
         {
             log.error(proceso, `Excepción: ${JSON.stringify(e.message)}`);
         }
         log.debug(proceso, `Map - FIN`);
     }
 
     let reduce = (context) => {
 
         const proceso = `PTLY - Letras Anulacion Letra Deudores - Reduce`;
         const script = runtime.getCurrentScript();

         log.debug(proceso, `Reduce - INICIO`);
         log.debug(proceso, `76. Remaining usage: ${script.getRemainingUsage()} - time ${new Date()}`);
 
         let respuesta = { error: false, message:``, key: context.key, data: {} };
         let mensaje = ``;

         try
         {
             log.debug(proceso, `83. Reduce - Key : ${context.key} - Context - Values : ${JSON.stringify(context.values)}`);
 
             if (!isEmpty(context.values) && context.values.length > 0)
             {
                 for (let k = 0; k < context.values.length; k++)
                 {
                     let data = JSON.parse(context.values[k]);

                     try
                     {
                        let resultVoidLetra = voidLetra(data);
                        log.debug(proceso, `94.  resultVoidLetra: `+JSON.stringify(resultVoidLetra));
        
                        if (!resultVoidLetra.error)
                        {   
                            context.write(context.key, JSON.stringify(data));
                        }
                        else
                        {
                            let mensaje = `102. Error al anular registro de "Letra - Proceso Log" ID: ${data.idLog}, "Letra - Proceso Log Detalle" ID: ${data.idLogDet}, Letra Deudores ID: ${data.idLetra} - Detalles: ${resultVoidLetra.mensaje}`;
                            log.error(proceso, mensaje);
                        }
                     }
                     catch(e)
                     {
                         log.error(proceso, `Excepción: ${JSON.stringify(e)}`);
                     }
                 }
             }
         }
         catch (e)
         {
             respuesta.error = true;
             mensaje = `Excepcion Inesperada - Mensaje: ${JSON.stringify(e)}`;
             respuesta.detalle_error = mensaje;
             log.error(`Reduce error - `, mensaje);
         }
         log.debug(proceso, `Reduce - FIN`);
     }
 
     let summarize = (summary) => {
 
        const proceso = `PTLY - Letras Anulacion Letra Deudores - Summarize`;
        dataProcesar = [];
        idLogs = [];

        try {

            log.debug(proceso, `Inicio - Summarize - summary: ${JSON.stringify(summary)}`);

            summary.output.iterator().each(function (key, value)
            {
                let objResp = JSON.parse(value);
                if (!isEmpty(objResp))
                {
                    dataProcesar.push(objResp);
                }  
                return true;
            });

            if (dataProcesar.length > 0)
            {
                for (let i=0; i < dataProcesar.length; i++)
                {
                    log.debug(proceso,`Letra Log Proceso Detalle: ${dataProcesar[i].idLogDet} procesado correctamente.`);
                }

                if (!dataProcesar[0].preferenceRV)//SI LA PREFERENCIA CONTABLE INICIALMENTE ERA FALSE, SE REESTABLECE A FALSE
                {
                    let resultUpd = updAccountPreference(false);
                    log.debug(proceso, `153.  resultUpd-desactive: ${JSON.stringify(resultUpd)}`);
                }
            }

            log.audit(proceso,`Total registros procesados: ${dataProcesar.length}`);

            log.debug(proceso, `Fin - Summarize`);

        }
        catch (e)
        {
            log.error(`Summarize catch error`, JSON.stringify(e.message));
        }
     }


     let getTransactionsVoid = () => 
     {
        let data = [];
 
        try
        {
            let preferenceRV = getAccountPreferenceRV();
            let saveSearch = search.load({
                id: `customsearch_ptly_letra_proc_log_det_3_2`
            });

            let resultSearch = saveSearch.run();
            let resultIndex = 0;
            let resultStep = 1000; // Number of records returned in one step (maximum is 1000)
            let resultado; // temporary variable used to store the result set
            let rangoInicial = 0;
            let completeResultSet = [];

            do {
                resultado = resultSearch.getRange({
                    start: resultIndex,
                    end: resultIndex + resultStep
                });
    
                if (!isEmpty(resultado) && resultado.length > 0)
                {
                    if (rangoInicial==0) completeResultSet = resultado;
                    else completeResultSet = completeResultSet.concat(resultado);
                }
                resultIndex = resultIndex + resultStep;
            } while (!isEmpty(resultado) && resultado.length > 0)
            rangoInicial = rangoInicial + resultStep;
    
            for (let i=0; !isEmpty(completeResultSet) && i < completeResultSet.length; i++)
            {
                let objeto = {};
                objeto.idLog = completeResultSet[i].getValue({name: resultSearch.columns[0]});
                objeto.idLogDet = completeResultSet[i].getValue({name: resultSearch.columns[1]});
                objeto.idLetra = completeResultSet[i].getValue({name: resultSearch.columns[2]});
                objeto.idLetraCT = completeResultSet[i].getValue({name: resultSearch.columns[3]});
                objeto.idCanje = completeResultSet[i].getValue({name: resultSearch.columns[4]});
                objeto.idCanjeCT = completeResultSet[i].getValue({name: resultSearch.columns[5]});
                objeto.preferenceRV = preferenceRV.reversalVoiding;
                data.push(objeto);
            }

            if (!preferenceRV.reversalVoiding && data.length > 0)//SI LA PREFERENCIA CONTABLE INICIALMENTE ERA FALSE, SE ACTIVA PARA PODER EJECUTAR EL SCRIPT
            {
                let resultUpd = updAccountPreference(true);
                log.debug(proceso, `218.  resultUpd-active: ${JSON.stringify(resultUpd)}`);
            }
        
            return data;
        }
        catch(e)
        {
            log.error(procesoz, `Excepcion en function getTransactionsVoid - Detalles: ${JSON.stringify(e)}`);
            return data;
        }
     }

    let voidLetra = (data) => {

        let responseObj = { error: false, mensaje: ``, idRec: null };

        try
        {
            let id = transaction.void({
                type: data.idLetraCT, //disable Void Transactions Using Reversing Journals in Account Pref
                id: data.idLetra
            });

            responseObj.idRec = id;  
        }
        catch(e)
        {
            responseObj.error = true;
            responseObj.mensaje = `Excepcion inesperada al anular transacción de Letra Deudores, Letra - Proceso Log Detalle ID: ${data.idLogDet} - Letra ID: ${data.idLetra} - Detalles: ${JSON.stringify(e)}`;
        }

        return responseObj;			
    }

    let voidCanje = (data) => {

        let responseObj = { error: false, mensaje: ``, idRec: null };

        try
        {
            let id = transaction.void({
                type: data.idCanjeCT, //disable Void Transactions Using Reversing Journals in Account Pref
                id: data.idCanje
            });

            responseObj.idRec = id;  
        }
        catch(e)
        {
            responseObj.error = true;
            responseObj.mensaje = `Excepcion inesperada al anular transacción de Canje de Letra, Letra - Proceso Log Detalle ID: ${data.idLogDet} - Canje ID: ${data.idCanje} - Detalles: ${JSON.stringify(e)}`;
        }

        return responseObj;			
    }

    let isEmpty = (value) => {

        if (value === ``)
        {
            return true;
        }

        if (value === null)
        {
            return true;
        }

        if (value === undefined)
        {
            return true;
        }
        
        if (value === `undefined`)
        {
            return true;
        }

        if (value === `null`)
        {
            return true;
        }

        return false;
    }

    let updAccountPreference = (value) => {

        let responseObj = { error: false, mensaje: `` };

        try
        {
            const accountingConfig = config.load({
                type: config.Type.ACCOUNTING_PREFERENCES
            });

            let reversalVoiding = accountingConfig.getValue({
                fieldId: 'REVERSALVOIDING'
            });

            log.debug(proceso, `318. value: ${value} - reversalVoiding: ${reversalVoiding}`);

            accountingConfig.setValue({
                fieldId: 'REVERSALVOIDING',
                value: value
            });

            accountingConfig.save();
        }
        catch(e)
        {
            responseObj.error = true;
            responseObj.mensaje = `Excepcion inesperada al actualizar preferencia contable funcion "updAccountPreference" - Detalles: ${JSON.stringify(e)}`;
        }

        return responseObj;			
    }

    let getAccountPreferenceRV = () => {

        let responseObj = { error: false, mensaje: ``, reversalVoiding: false  };

        try
        {
            const accountingConfig = config.load({
                type: config.Type.ACCOUNTING_PREFERENCES
            });

            let reversalVoiding = accountingConfig.getValue({
                fieldId: 'REVERSALVOIDING'
            });

            responseObj.reversalVoiding = reversalVoiding;
        }
        catch(e)
        {
            responseObj.error = true;
            responseObj.mensaje = `Excepcion inesperada al actualizar preferencia contable funcion "updAccountPreference" - Detalles: ${JSON.stringify(e)}`;
        }

        return responseObj;			
    }

     return {
         getInputData: getInputData,
         map: map,
         reduce: reduce,
         summarize: summarize
     }
 });