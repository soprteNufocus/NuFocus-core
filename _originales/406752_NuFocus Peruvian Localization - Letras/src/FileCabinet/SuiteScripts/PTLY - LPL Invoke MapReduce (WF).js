/**
 * @NApiVersion 2.1
 * @NScriptType workflowactionscript
 */
 define([`N/task`, `N/runtime`],

 function (task, runtime) {
   
    let nameProcess = `PTLY - LPL Invoke MapReduce (WF)`; //Process name for LOGS

    /**
     * Definition of the Suitelet script trigger point.
     *
     * @param {Object} scriptContext
     * @param {Record} scriptContext.newRecord - New record
     * @param {Record} scriptContext.oldRecord - Old record
     * @Since 2016.1
     */
    function onAction(scriptContext) {

        log.audit(nameProcess, `onAction - INICIO del proceso`);

        try
        {
            let rec = scriptContext.newRecord;
            log.debug(nameProcess,`26. rec: ${JSON.stringify(rec)}`);

            let currentProcess = rec.getValue({
                fieldId: `custrecord_ptly_letra_proc_log_tipo`
            });
            log.debug(nameProcess,`31. currentProcess: ${currentProcess}`);

            let currScript = runtime.getCurrentScript();
            log.debug(nameProcess,`34. currScript: ${JSON.stringify(currScript)}`);

            let envioClienteProcess = currScript.getParameter(`custscript_ptly_lpl_invok_mr_1`);
            log.debug(nameProcess,`37. envioClienteProcess: ${envioClienteProcess}`);

            let aceptarLetrasProcess = currScript.getParameter(`custscript_ptly_lpl_invok_mr_4`);
            log.debug(nameProcess,`40. aceptarLetrasProcess: ${aceptarLetrasProcess}`);

            let rechazarLetrasProcess = currScript.getParameter(`custscript_ptly_lpl_invok_mr_7`);
            log.debug(nameProcess,`43. rechazarLetrasProcess: ${rechazarLetrasProcess}`);

            let canjeProcess = currScript.getParameter(`custscript_ptly_lpl_invok_mr_8`);
            log.debug(nameProcess,`46. canjeProcess: ${canjeProcess}`);

            let genPlanillaProcess = currScript.getParameter(`custscript_ptly_lpl_invok_mr_14`);
            log.debug(nameProcess,`49. genPlanillaProcess: ${genPlanillaProcess}`);

            let valBancoProcess = currScript.getParameter(`custscript_ptly_lpl_invok_mr_11`);
            log.debug(nameProcess,`52. valBancoProcess: ${valBancoProcess}`);

            let aceptBancoProcess = currScript.getParameter(`custscript_ptly_lpl_invok_mr_17`);
            log.debug(nameProcess,`55. aceptBancoProcess: ${aceptBancoProcess}`);

            let descuentoProcess = currScript.getParameter(`custscript_ptly_lpl_invok_mr_20`);
            log.debug(nameProcess,`58. descuentoProcess: ${descuentoProcess}`);

            let protestoProcess = currScript.getParameter(`custscript_ptly_lpl_invok_mr_23`);
            log.debug(nameProcess,`61. protestoProcess: ${protestoProcess}`);

            //ENVIAR LETRAS AL CLIENTE
            if (currentProcess == envioClienteProcess)
            {
                let scriptID = currScript.getParameter(`custscript_ptly_lpl_invok_mr_2`);
                log.debug(nameProcess,`67. envioClienteProcess - scriptID: ${scriptID}`);

                let deploymentID = currScript.getParameter(`custscript_ptly_lpl_invok_mr_3`);
                log.debug(nameProcess,`70. envioClienteProcess - deploymentID: ${deploymentID}`);

                if (!isEmpty(scriptID))
                {
                    if (!isEmpty(deploymentID))
                    {
                        let result = createTask(scriptID, deploymentID);
                        log.debug(nameProcess,`77. result: ${JSON.stringify(result)}`);
                    }
                    else
                    {
                        log.error(nameProcess,`envioClienteProcess - Parametro Deployment ID nulo`);    
                    }
                }
                else
                {
                    log.error(nameProcess,`envioClienteProcess - Parametro Script ID nulo`);    
                }
            }

            //ACEPTAR / RECHAZAR LETRAS CLIENTE
            if (currentProcess == aceptarLetrasProcess || currentProcess == rechazarLetrasProcess)
            {
                let scriptID = currScript.getParameter(`custscript_ptly_lpl_invok_mr_5`);
                log.debug(nameProcess,`94. aceptarLetrasProcess-rechazarLetrasProcess - scriptID: ${scriptID}`);

                let deploymentID = currScript.getParameter(`custscript_ptly_lpl_invok_mr_6`);
                log.debug(nameProcess,`97. aceptarLetrasProcess-rechazarLetrasProcess - deploymentID: ${deploymentID}`);

                if (!isEmpty(scriptID))
                {
                    if (!isEmpty(deploymentID))
                    {
                        let result = createTask(scriptID, deploymentID);
                        log.debug(nameProcess,`104. aceptarLetrasProcess-rechazarLetrasProcess - result: ${JSON.stringify(result)}`);
                    }
                    else
                    {
                        log.error(nameProcess,`aceptarLetrasProcess-rechazarLetrasProcess - Parametro Deployment ID nulo`);    
                    }
                }
                else
                {
                    log.error(nameProcess,`aceptarLetrasProcess-rechazarLetrasProcess - Parametro Script ID nulo`);    
                }
            }

            //CANJE
            if (currentProcess == canjeProcess)
            {
                let scriptID = currScript.getParameter(`custscript_ptly_lpl_invok_mr_9`);
                log.debug(nameProcess,`121. canjeProcess - scriptID: ${scriptID}`);

                let deploymentID = currScript.getParameter(`custscript_ptly_lpl_invok_mr_10`);
                log.debug(nameProcess,`124. canjeProcess - deploymentID: ${deploymentID}`);

                if (!isEmpty(scriptID))
                {
                    if (!isEmpty(deploymentID))
                    {
                        let result = createTask(scriptID, deploymentID);
                        log.debug(nameProcess,`131. canjeProcess - result: ${JSON.stringify(result)}`);
                    }
                    else
                    {
                        log.error(nameProcess,`canjeProcess - Parametro Deployment ID nulo`);    
                    }
                }
                else
                {
                    log.error(nameProcess,`canjeProcess - Parametro Script ID nulo`);    
                }
            }

            //GENERAR PLANILLA BANCO
            if (currentProcess == genPlanillaProcess)
            {
                let scriptID = currScript.getParameter(`custscript_ptly_lpl_invok_mr_15`);
                log.debug(nameProcess,`148. genPlanillaProcess - scriptID: ${scriptID}`);

                let deploymentID = currScript.getParameter(`custscript_ptly_lpl_invok_mr_16`);
                log.debug(nameProcess,`151. genPlanillaProcess - deploymentID: ${deploymentID}`);

                if (!isEmpty(scriptID))
                {
                    if (!isEmpty(deploymentID))
                    {
                        let result = createTask(scriptID, deploymentID);
                        log.debug(nameProcess,`158. genPlanillaProcess - result: ${JSON.stringify(result)}`);
                    }
                    else
                    {
                        log.error(nameProcess,`genPlanillaProcess - Parametro Deployment ID nulo`);    
                    }
                }
                else
                {
                    log.error(nameProcess,`genPlanillaProcess - Parametro Script ID nulo`);    
                }
            }

            //VALIDACION BANCO
            if (currentProcess == valBancoProcess)
            {
                let scriptID = currScript.getParameter(`custscript_ptly_lpl_invok_mr_12`);
                log.debug(nameProcess,`175. valBancoProcess - scriptID: ${scriptID}`);

                let deploymentID = currScript.getParameter(`custscript_ptly_lpl_invok_mr_13`);
                log.debug(nameProcess,`178. valBancoProcess - deploymentID: ${deploymentID}`);

                if (!isEmpty(scriptID))
                {
                    if (!isEmpty(deploymentID))
                    {
                        let result = createTask(scriptID, deploymentID);
                        log.debug(nameProcess,`185. valBancoProcess - result: ${JSON.stringify(result)}`);
                    }
                    else
                    {
                        log.error(nameProcess,`valBancoProcess - Parametro Deployment ID nulo`);    
                    }
                }
                else
                {
                    log.error(nameProcess,`valBancoProcess - Parametro Script ID nulo`);    
                }
            }

            //ACEPTACION BANCO
            if (currentProcess == aceptBancoProcess)
            {
                let scriptID = currScript.getParameter(`custscript_ptly_lpl_invok_mr_18`);
                log.debug(nameProcess,`202. aceptBancoProcess - scriptID: ${scriptID}`);

                let deploymentID = currScript.getParameter(`custscript_ptly_lpl_invok_mr_19`);
                log.debug(nameProcess,`205. aceptBancoProcess - deploymentID: ${deploymentID}`);

                if (!isEmpty(scriptID))
                {
                    if (!isEmpty(deploymentID))
                    {
                        let result = createTask(scriptID, deploymentID);
                        log.debug(nameProcess,`212. aceptBancoProcess - result: ${JSON.stringify(result)}`);
                    }
                    else
                    {
                        log.error(nameProcess,`aceptBancoProcess - Parametro Deployment ID nulo`);    
                    }
                }
                else
                {
                    log.error(nameProcess,`aceptBancoProcess - Parametro Script ID nulo`);    
                }
            }

            //LETRAS EN DESCUENTO
            if (currentProcess == descuentoProcess)
            {
                let scriptID = currScript.getParameter(`custscript_ptly_lpl_invok_mr_21`);
                log.debug(nameProcess,`229. descuentoProcess - scriptID: ${scriptID}`);

                let deploymentID = currScript.getParameter(`custscript_ptly_lpl_invok_mr_22`);
                log.debug(nameProcess,`232. descuentoProcess - deploymentID: ${deploymentID}`);

                if (!isEmpty(scriptID))
                {
                    if (!isEmpty(deploymentID))
                    {
                        let result = createTask(scriptID, deploymentID);
                        log.debug(nameProcess,`239. descuentoProcess - result: ${JSON.stringify(result)}`);
                    }
                    else
                    {
                        log.error(nameProcess,`descuentoProcess - Parametro Deployment ID nulo`);    
                    }
                }
                else
                {
                    log.error(nameProcess,`descuentoProcess - Parametro Script ID nulo`);    
                }
            }

            //PROTESTO
            if (currentProcess == protestoProcess)
            {
                let scriptID = currScript.getParameter(`custscript_ptly_lpl_invok_mr_24`);
                log.debug(nameProcess,`256. protestoProcess - scriptID: ${scriptID}`);

                let deploymentID = currScript.getParameter(`custscript_ptly_lpl_invok_mr_25`);
                log.debug(nameProcess,`259. protestoProcess - deploymentID: ${deploymentID}`);

                if (!isEmpty(scriptID))
                {
                    if (!isEmpty(deploymentID))
                    {
                        let result = createTask(scriptID, deploymentID);
                        log.debug(nameProcess,`266. protestoProcess - result: ${JSON.stringify(result)}`);
                    }
                    else
                    {
                        log.error(nameProcess,`protestoProcess - Parametro Deployment ID nulo`);    
                    }
                }
                else
                {
                    log.error(nameProcess,`protestoProcess - Parametro Script ID nulo`);    
                }
            }
        
        } catch (e) {
            log.error(nameProcess, `Netsuite Exception onAction - Details ` + e.message);
        }

        log.audit(nameProcess, `onAction - FIN del nameProcess`);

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

    let createTask = (scriptID, deploymentID) => {

        try
        {
            let mrTask = task.create({
                taskType: task.TaskType.MAP_REDUCE
            });

            mrTask.scriptId = scriptID;
            mrTask.deploymentId = deploymentID;

            let mrTaskId = mrTask.submit();
            //log.debug(nameProcess,`329. mrTaskId: ${JSON.stringify(mrTaskId)}`);

            return true;
        
        } catch (e) {
            log.error(nameProcess, `Netsuite Exception onAction - Details ` + e.message);
            return false;
        }
    }

    return {
        onAction : onAction
    };
    
});
