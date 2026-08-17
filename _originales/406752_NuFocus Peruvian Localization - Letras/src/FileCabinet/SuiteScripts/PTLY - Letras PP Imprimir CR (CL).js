/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
 define([`N/currentRecord`, `N/url`, `N/https`, `N/runtime`, `N/ui/dialog`],

    function(currentRecord, url, https, runtime, dialog) {
        
        let print = () => {
    
            let recVendorPayment = currentRecord.get();
            let recId = recVendorPayment.id;
            let scriptID = `customscript_ptly_letra_pp_impr_cr_sl`;
            let deploymentID = `customdeploy1`;

            log.debug(`16`, `recId: ${recId} - deploymentID: ${deploymentID} - scriptID: ${scriptID}`);

            if (!isEmpty(scriptID) && !isEmpty(deploymentID))
            {
                let urlResolve = url.resolveScript({
                    scriptId: scriptID,
                    deploymentId: deploymentID,
                    returnExternalUrl: true
                });
                
                let parametros = { idTrans: recId };
                log.debug(`27`,`urlResolve: ${urlResolve} - parametros: ${JSON.stringify(parametros)}`);

                let response = https.post({
                    url: urlResolve,
                    body: parametros
                });
                log.debug(`33`, `response: ${JSON.stringify(response)}`);

                if (response.code == 200)
                {
                    let respBody =  JSON.parse(response.body);
                    log.debug(`38`, `respBody: ${JSON.stringify(respBody)}`);

                    let fileUrl = respBody.fileUrl;

                    if (!isEmpty(fileUrl))
                    {
                        let accountId = runtime.accountId;
                        let domain = url.resolveDomain({
                            hostType: url.HostType.APPLICATION,
                            accountId: accountId
                        });
                        log.debug(`49`,`fileUrl: ${fileUrl} - accountId: ${accountId} - domain: ${JSON.stringify(domain)}`);

                        let extUrlFile = `https://${domain}${fileUrl}`;
                        log.debug(`52`, `extUrlFile: ${extUrlFile}`);

                        if (!isEmpty(extUrlFile))
                        {
                            window.open(extUrlFile);
                        }
                    }
                    else
                    {
                        let myMsg = {
                            title: `Información`,
                            message: `No se pudo generar archivo PDF ya que no se encontró URL externa, por favor verifique con el administrador del script.`,
                        };
                        dialog.alert(myMsg);
                    }
                }
            }
        }
    
        /**
         * Validation function to be executed when record is saved.
         *
         * @param {Object} scriptContext
         * @param {Record} scriptContext.currentRecord - Current form record
         * @returns {boolean} Return true if record is valid
         *
         * @since 2015.2
         */
        let saveRecord = (scriptContext) => {
    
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
            print: print,
            saveRecord: saveRecord
        };    
    });