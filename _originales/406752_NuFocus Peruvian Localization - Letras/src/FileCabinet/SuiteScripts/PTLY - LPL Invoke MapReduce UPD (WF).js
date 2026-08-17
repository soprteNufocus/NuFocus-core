/**
 * @NApiVersion 2.1
 * @NScriptType workflowactionscript
 */
 define([`N/task`, `N/runtime`],

 function (task, runtime) {
   
    let nameProcess = `PTLY - LPL Invoke MapReduce UPD (WF)`; //Process name for LOGS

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

            let canjeProcessUPD = currScript.getParameter(`custscript_ptly_lpl_invok_upd_mr_1`);
            log.debug(nameProcess,`37. canjeProcessUPD: ${canjeProcessUPD}`);

            let valBancoProcess = currScript.getParameter(`custscript_ptly_lpl_invok_upd_mr_4`);
            log.debug(nameProcess,`40. valBancoProcess: ${valBancoProcess}`);

            let aceptBancoProcess = currScript.getParameter(`custscript_ptly_lpl_invok_upd_mr_7`);
            log.debug(nameProcess,`43. aceptBancoProcess: ${aceptBancoProcess}`);

            let descuentoProcess = currScript.getParameter(`custscript_ptly_lpl_invok_upd_mr_10`);
            log.debug(nameProcess,`46. descuentoProcess: ${descuentoProcess}`);

            let protestoProcess = currScript.getParameter(`custscript_ptly_lpl_invok_upd_mr_13`);
            log.debug(nameProcess,`49. protestoProcess: ${protestoProcess}`);

            //CANJE
            if (currentProcess == canjeProcessUPD)
            {
                let scriptID = currScript.getParameter(`custscript_ptly_lpl_invok_upd_mr_2`);
                log.debug(nameProcess,`55. canjeProcessUPD - scriptID: ${scriptID}`);

                let deploymentID = currScript.getParameter(`custscript_ptly_lpl_invok_upd_mr_3`);
                log.debug(nameProcess,`58. canjeProcessUPD - deploymentID: ${deploymentID}`);

                if (!isEmpty(scriptID))
                {
                    if (!isEmpty(deploymentID))
                    {
                        let result = createTask(scriptID, deploymentID);
                        log.debug(nameProcess,`65. canjeProcessUPD - result: ${JSON.stringify(result)}`);
                    }
                    else
                    {
                        log.error(nameProcess,`canjeProcessUPD - Parametro Deployment ID nulo`);    
                    }
                }
                else
                {
                    log.error(nameProcess,`canjeProcessUPD - Parametro Script ID nulo`);    
                }
            }

            //VALIDACION BANCO
            if (currentProcess == valBancoProcess)
            {
                let scriptID = currScript.getParameter(`custscript_ptly_lpl_invok_upd_mr_5`);
                log.debug(nameProcess,`82. valBancoProcess - scriptID: ${scriptID}`);

                let deploymentID = currScript.getParameter(`custscript_ptly_lpl_invok_upd_mr_6`);
                log.debug(nameProcess,`85. valBancoProcess - deploymentID: ${deploymentID}`);

                if (!isEmpty(scriptID))
                {
                    if (!isEmpty(deploymentID))
                    {
                        let result = createTask(scriptID, deploymentID);
                        log.debug(nameProcess,`92. valBancoProcess - result: ${JSON.stringify(result)}`);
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
                let scriptID = currScript.getParameter(`custscript_ptly_lpl_invok_upd_mr_8`);
                log.debug(nameProcess,`109. aceptBancoProcess - scriptID: ${scriptID}`);

                let deploymentID = currScript.getParameter(`custscript_ptly_lpl_invok_upd_mr_9`);
                log.debug(nameProcess,`112. aceptBancoProcess - deploymentID: ${deploymentID}`);

                if (!isEmpty(scriptID))
                {
                    if (!isEmpty(deploymentID))
                    {
                        let result = createTask(scriptID, deploymentID);
                        log.debug(nameProcess,`119. aceptBancoProcess - result: ${JSON.stringify(result)}`);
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
                let scriptID = currScript.getParameter(`custscript_ptly_lpl_invok_upd_mr_11`);
                log.debug(nameProcess,`133. descuentoProcess - scriptID: ${scriptID}`);

                let deploymentID = currScript.getParameter(`custscript_ptly_lpl_invok_upd_mr_12`);
                log.debug(nameProcess,`136. descuentoProcess - deploymentID: ${deploymentID}`);

                if (!isEmpty(scriptID))
                {
                    if (!isEmpty(deploymentID))
                    {
                        let result = createTask(scriptID, deploymentID);
                        log.debug(nameProcess,`143. descuentoProcess - result: ${JSON.stringify(result)}`);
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
                let scriptID = currScript.getParameter(`custscript_ptly_lpl_invok_upd_mr_14`);
                log.debug(nameProcess,`163. protestoProcess - scriptID: ${scriptID}`);

                let deploymentID = currScript.getParameter(`custscript_ptly_lpl_invok_upd_mr_15`);
                log.debug(nameProcess,`166. protestoProcess - deploymentID: ${deploymentID}`);

                if (!isEmpty(scriptID))
                {
                    if (!isEmpty(deploymentID))
                    {
                        let result = createTask(scriptID, deploymentID);
                        log.debug(nameProcess,`173. protestoProcess - result: ${JSON.stringify(result)}`);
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
            //log.debug(nameProcess,`121. mrTaskId: ${JSON.stringify(mrTaskId)}`);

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
