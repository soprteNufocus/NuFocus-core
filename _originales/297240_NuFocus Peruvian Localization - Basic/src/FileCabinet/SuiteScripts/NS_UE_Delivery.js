/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */
define(['N/ui/message', './Validates_Librarys/NS_Library_Validate_License','N/log','N/runtime'],

    (message, validateLicense,log,runtime) => {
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

        }

        /**
         * Defines the function definition that is executed before record is submitted.
         * @param {Object} scriptContext
         * @param {Record} scriptContext.newRecord - New record
         * @param {Record} scriptContext.oldRecord - Old record
         * @param {string} scriptContext.type - Trigger type; use values from the context.UserEventType enum
         * @since 2015.2
         */
        const beforeSubmit = (scriptContext) => {
          
          if(runtime.executionContext == 'CSVIMPORT'){
            var currentRecord = scriptContext.newRecord
            var document = currentRecord.getValue('custrecord_ns_driv_doctype')
            var driverDocument = currentRecord.getValue('custrecord_ns_driv_docnumber')
            var Modalidad = currentRecord.getValue('custrecord_ns_pe_mod_transporte')
            /*var respuesta = validateLicense.RunValidator(document,driverDocument);
            log.debug('respuesta',respuesta)
            if(!respuesta.response){
              throw respuesta.message
            }
            var licencia = currentRecord.getValue('custrecord_ns_licencia')
            var respuesta2 = validateLicense.validarDocumentDriver(licencia);*/
            if (Modalidad == 2) 
            {
                var driverdocument = currentRecord.getValue('custrecord_ns_driv_docnumber')
                var respuesta = validateLicense.RunValidator(document, driverdocument);
                if (!respuesta.response) {
                    throw respuesta.message
                }
                var licencia = currentRecord.getValue('custrecord_ns_licencia')
                var respuesta2 = validateLicense.validarDocumentDriver(licencia);
                if (!respuesta2.response) {
                    throw respuesta2.message
                }
                var plate = currentRecord.getValue('custrecord_ns_pe_placa');
                var respuestaPlaca = validateLicense.validarPlateDriver(plate);
                if (!respuestaPlaca.response) {
                    throw respuestaPlaca.message
                }
            }
            else {
                var registro = currentRecord.getValue('custrecord_ns_pe_num_mtc');
                var respuestaRegistro = validateLicense.validarRegistroMtc(registro);
                if (!respuestaRegistro.response) {
                    throw respuestaRegistro.message
                }
            }
            if(Modalidad == 1){
                var company = ''
                var mtc = ''
                var ruc = ''
                if(currentRecord.getValue('custrecord_ns_pe_company_name') == ''){
                    company = 'NS COMPANY NAME'
                }
                if(currentRecord.getValue('custrecord_ns_pe_num_mtc') == ''){
                    mtc = ', NS REGISTRO MTC'
                }
                if(currentRecord.getValue('custrecord_ns_pe_ruc_vendor') == ''){
                    ruc = ', NS RUC VENDOR'
                }
                if(currentRecord.getValue('custrecord_ns_pe_company_name') == '' ||
                   currentRecord.getValue('custrecord_ns_pe_num_mtc') == '' || 
                   currentRecord.getValue('custrecord_ns_pe_ruc_vendor') == ''){
                  throw "Introduzca valores para: "+company+mtc+ruc
                }
            }
            if(Modalidad == 2){
                var company = ''
                var mtc = ''
                if(currentRecord.getValue('custrecord_ns_pe_nombre') == ''){
                    company = 'NS NOMBRE CONDUCTOR'
                }
                if(currentRecord.getValue('custrecord_ns_driv_lastname') == ''){
                    mtc = ', NS APELLIDO CONDUCTOR'
                }
                if(currentRecord.getValue('custrecord_ns_pe_nombre') == '' ||
                   currentRecord.getValue('custrecord_ns_driv_lastname') == ''){
                    throw "Introduzca valores para: "+company+mtc
                }
            }
           /*if(!respuesta2.response){
                throw respuesta2.message
            }*/
          }

           
        }

        /**
         * Defines the function definition that is executed after record is submitted.
         * @param {Object} scriptContext
         * @param {Record} scriptContext.newRecord - New record
         * @param {Record} scriptContext.oldRecord - Old record
         * @param {string} scriptContext.type - Trigger type; use values from the context.UserEventType enum
         * @since 2015.2
         */
        const afterSubmit = (scriptContext) => {

        }

        return {beforeLoad, beforeSubmit, afterSubmit}

    });
