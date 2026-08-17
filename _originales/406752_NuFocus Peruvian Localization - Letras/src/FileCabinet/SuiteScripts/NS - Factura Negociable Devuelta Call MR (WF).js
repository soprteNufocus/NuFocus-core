/**
 * @NApiVersion 2.1
 * @NScriptType workflowactionscript
 */
 define([`N/task`, `N/runtime`],

 function (task, runtime) {
   
    let nameProcess = `PTLY - Factura Negociable Devuelta Call MR (WF)`; //Process name for LOGS

    /**
     * Definition of the Suitelet script trigger point.
     *
     * @param {Object} scriptContext
     * @param {Record} scriptContext.newRecord - New record
     * @param {Record} scriptContext.oldRecord - Old record
     * @Since 2024.5
     */
    function onAction(scriptContext) {

        log.audit(nameProcess, `onAction - INICIO del proceso`);

        try
        {
            let currScript = runtime.getCurrentScript();
            let scriptID = currScript.getParameter(`custscript_ns_fn_devuelta_call_mr_wf_1`);
            let deploymentID = currScript.getParameter(`custscript_ns_fn_devuelta_call_mr_wf_2`);

            log.debug(nameProcess,`29. currScript: ${JSON.stringify(currScript)}`);
            log.debug(nameProcess,`30. scriptID: ${scriptID}`);
            log.debug(nameProcess,`31. deploymentID: ${deploymentID}`);

            if (!isEmpty(scriptID))
            {
                if (!isEmpty(deploymentID))
                {
                    let mrTask = task.create({
                        taskType: task.TaskType.MAP_REDUCE
                    });

                    mrTask.scriptId = scriptID;
                    mrTask.deploymentId = deploymentID;

                    let mrTaskId = mrTask.submit();
                    log.debug(nameProcess,`45. mrTaskId: ${JSON.stringify(mrTaskId)}`);
                }
                else
                {
                    log.error(nameProcess,`Parametro Deployment ID nulo`);    
                }
            }
            else
            {
                log.error(nameProcess,`Parametro Script ID nulo`);    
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

    return {
        onAction : onAction
    };
    
});
