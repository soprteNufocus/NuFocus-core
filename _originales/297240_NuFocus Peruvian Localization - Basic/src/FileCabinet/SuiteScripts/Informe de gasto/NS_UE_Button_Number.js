/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */
define(['N/runtime','N/log'],
    
    (runtime,log) => {
        /**
         * Defines the function definition that is executed before record is loaded.
         * @param {Object} scriptContext
         * @param {Record} scriptContext.newRecord - New record
         * @param {string} scriptContext.type - Trigger type; use values from the context.UserEventType enum
         * @param {Form} scriptContext.form - Current form
         * @param {ServletRequest} scriptContext.request - HTTP request information sent from the browser for a client action only.
         * @since 2015.2
         */
        const beforeLoad = (scriptContext) => {
                var userObj = runtime.getCurrentUser().getPreference({
                        name: 'language'
                });
                if(userObj == 'en'){
                        log.debug('idioma', 'en')
                        var form = scriptContext.form;
                        form.addButton({
                                id: 'custpage_suiteletbutton',
                                label: 'Create Number',
                                functionName: 'buttonfxn'
                        });
                        form.clientScriptModulePath = './NS_CLNT_AdicionCamposInformeGasto.js';
                }else if(userObj == 'en_US'){
                        log.debug('idioma', 'en_US')
                        var form = scriptContext.form;
                        form.addButton({
                                id: 'custpage_suiteletbutton',
                                label: 'Create Number',
                                functionName: 'buttonfxn'
                        });
                        form.clientScriptModulePath = './NS_CLNT_AdicionCamposInformeGasto.js';
                }else if(userObj == 'es_ES'){
                        log.debug('idioma', 'es_ES')
                        var form = scriptContext.form;
                        form.addButton({
                                id: 'custpage_suiteletbutton',
                                label: 'Crear Número',
                                functionName: 'buttonfxn'
                        });
                        form.clientScriptModulePath = './NS_CLNT_AdicionCamposInformeGasto.js';
                }else if(userObj == 'es_AR'){
                        log.debug('idioma', 'es_AR')
                        var form = scriptContext.form;
                        form.addButton({
                                id: 'custpage_suiteletbutton',
                                label: 'Crear Número',
                                functionName: 'buttonfxn'
                        });
                        form.clientScriptModulePath = './NS_CLNT_AdicionCamposInformeGasto.js';
                    }

        }


        return {beforeLoad}

    });
