    /**
     * File: ns_library_ple_transac_eeff.js
     * @NApiVersion 2.1
     * @NModuleScope Public
     */

    define(['N/runtime', 'N/log', 'N/search', 'N/record', 'N/query', 'N/format'],
        function (runtime, log, search, record, query, format) {
            var metodoPago = 'custbody_ns_med_pago_pe';
            var idCustomPage_Rubro = 'custpage_ns_rubro_directo';
            var idRubro = 'custbody_ns_ple_rub_met_directo';
            var idCustomPage_Col = 'custpage_ns_col_directo';
            var idCol = 'custcol_ns_ple_rub_met_directo';
            
            /*****************************************************
             * Filtra Line Fields del Metodo Directo en las Transacciones por el CLIENT
             * Name : NS RUBROS MÉTODO DIRECTO
             * ID   : custcol_ns_ple_rub_met_directo
             *************************************************** */
            function filtrarByFieldChanged(scriptContext){
                var currentRCD = scriptContext.currentRecord;
                var name = scriptContext.fieldId;
                var type = scriptContext.mode;
                var sublistName = scriptContext.sublistId;
                const subsidiary = currentRCD.getValue('subsidiary');
                

                if (sublistName == 'line' && name == 'account') {
                    log.debug("FieldChange", sublistName + " - " + name)
                    log.debug("subsidiary", subsidiary);
                    log.debug("validarFeature", validarFeature(subsidiary, 14));
                    if (!validarFeature(subsidiary, 14)){
                        const campoDirectoCol = currentRCD.getSublistField({
                            sublistId: 'line',
                            fieldId: 'custpage_ns_col_directo',
                            line: 0
                        }) || null;
                        log.debug("COL", campoDirectoCol)
                        if (campoDirectoCol) campoDirectoCol.isDisabled = true;
                        return;
                    } 
                    var subsi = currentRCD.getValue('subsidiary');
                    var ntype = currentRCD.getValue('ntype');
                    const subsidiaria = Number(subsi);
                    const type = Number(ntype);
                    log.debug("Valores Client", subsi + " - " + ntype );
                    var seriesSearch = search.create({
                        type : "customrecord_ns_config_transacc",
                        filters : [
                            ["custrecord_ns_config_transacc_subsi","is", subsidiaria], "AND",
                            ["custrecord_ns_config_transacc_transac","is", type]
                        ],
                        columns : [
                            "custrecord_ns_config_transacc_rubro",
                            "custrecord_ns_config_transacc_tipo"
                        ]
                    });
                    var results = seriesSearch.run().getRange(0, 1);
                    if(!results ||  !results.length){
                        log.error("ERROR LOGICA 2", "Esa transaccion o subsidiaria no fue configurada en NS EFE - Configuracion Transacciones");
                        return true;
                    }

                    var columns = seriesSearch.columns;

                    var configRubro = results[0].getValue(columns[0]);
                    var configTipo = results[0].getValue(columns[1]);
                    const codRubro = Number(configRubro);
                    log.debug("configTipo", configTipo);
                    if (configTipo != 1) {
                    currentRCD.setCurrentSublistValue({
                        sublistId: 'line',
                        fieldId: 'custcol_ns_ple_rub_met_directo',
                        value: codRubro,
                        ignoreFieldChange: true
                    });
                    }
                    
                    return true;
                }

                

                /*if (sublistName == 'item' && name == 'item') {
                    var subsi = currentRCD.getValue('subsidiary');
                    var ntype = currentRCD.getValue('ntype');
                    const subsidiaria = Number(subsi);
                    const type = Number(ntype);
                    log.debug("Valores Client", subsi + " - " + ntype );
                    var seriesSearch = search.create({
                        type : "customrecord_ns_config_transacc",
                        filters : [
                            ["custrecord_ns_config_transacc_subsi","is", subsidiaria], "AND",
                            ["custrecord_ns_config_transacc_transac","is", type]
                        ],
                        columns : [
                            "custrecord_ns_config_transacc_rubro",
                            "custrecord_ns_config_transacc_tipo"
                                
                        ]
                        });
                    var results = seriesSearch.run().getRange(0, 1);
                    if(!results ||  !results.length){
                        return;
                    }

                    var columns = seriesSearch.columns;

                    var configRubro = results[0].getValue(columns[0]);
                    var configTipo = results[0].getValue(columns[1]);
                    const codRubro = Number(configRubro);
                    log.debug("configTipo", configTipo);
                    if (configTipo != 1) {
                        currentRCD.setCurrentSublistValue({
                            sublistId: 'item',
                            fieldId: 'custcol_ns_ple_rub_met_directo',
                            value: codRubro,
                            ignoreFieldChange: true
                        });
                    }
                    
                    return true;
                }*/

                if (name == 'subsidiary') {
                    log.debug("FieldChange", name)
                    log.debug("subsidiary", subsidiary);
                    if (!validarFeature(subsidiary, 14)){
                        const campoDirecto = currentRCD.getField({ fieldId: "custpage_ns_rubro_directo" });
    
                        if (campoDirecto) {
                            campoDirecto.isMandatory = false;
                            campoDirecto.isDisplay = false;
                        }
                        return;
                    } 
                    var subsi = currentRCD.getValue('subsidiary');
                    var ntype = currentRCD.getValue('ntype');
                    const baserecordtype = currentRCD.getValue("baserecordtype");

                    if(!subsi) return true;

                    const subsidiaria = Number(subsi);
                    const type = Number(ntype);

                    var seriesSearch = search.create({
                        type : "customrecord_ns_config_transacc",
                        filters : [
                            ["custrecord_ns_config_transacc_subsi","is", subsidiaria], "AND",
                            ["custrecord_ns_config_transacc_transac","is", type]
                        ],
                        columns : [
                            "custrecord_ns_config_transacc_rubro",
                            "custrecord_ns_config_transacc_tipo"
                        ]
                    });
                    var results = seriesSearch.run().getRange(0, 1);
                    log.debug("results", results)
                    const campoDirecto = currentRCD.getField({ fieldId: "custbody_ns_ple_rub_met_directo" });
                    
                    if((!results ||  !results.length) && (baserecordtype == "customerpayment" || baserecordtype == "vendorpayment" ||  baserecordtype == "check" || baserecordtype == "journalentry")){
                        
                        log.error("ERROR", "Esa transaccion o subsidiaria no fue configurada en NS EFE - Configuracion Transacciones");

                        if ((baserecordtype == "journalentry") && (!results ||  !results.length)) {
                            const campoDirectoJournal = currentRCD.getField({ fieldId: "custpage_ns_rubro_directo" });
                            const campoColDirecto = currentRCD.getSublistField({
                                sublistId: 'line',
                                fieldId: 'custcol_ns_ple_rub_met_directo',
                                line: 0
                            }) || null;
                            if (campoDirectoJournal) {
                                campoDirectoJournal.isMandatory = false;
                                campoDirectoJournal.isVisible = false;
                            }
                            const campoColDirectoJournal = currentRCD.getSublistField({
                                sublistId: 'line',
                                fieldId: 'custpage_ns_col_directo',
                                line: 0
                            }) || null;
                            log.debug("campoColDirectoJournal", campoColDirectoJournal);
                            if(campoColDirectoJournal) campoColDirectoJournal.isDisabled = true;

                            if (campoColDirecto) {
                                campoColDirecto.isDisabled = true;
                            }

                            if (campoDirecto) {
                                campoDirecto.isMandatory = false;
                                campoDirecto.isVisible = false;
                            }

                            return true;
                        }

                        
                        
                        if (campoDirecto && baserecordtype != "journalentry") {
                            campoDirecto.isMandatory = false;
                            campoDirecto.isVisible = false;
                        }

                        
                        return true;
                    }else{
                        
                        if (baserecordtype == "journalentry") {
                            const columnsJournal = seriesSearch.columns;
                            const configTipoJournal = results[0].getValue(columnsJournal[1]);

                            const campoDirectoJournal = currentRCD.getField({ fieldId: "custpage_ns_rubro_directo" });

                            if (configTipoJournal != 1) {
                                if (campoDirectoJournal) {
                                    campoDirectoJournal.isMandatory = false;
                                    campoDirectoJournal.isVisible = false;
                                }
                            }else if (campoDirectoJournal) {
                                campoDirectoJournal.isMandatory = true;
                                campoDirectoJournal.isVisible = true;
                            }
                            const campoColDirectoJournal = currentRCD.getSublistField({
                                sublistId: 'line',
                                fieldId: 'custpage_ns_col_directo',
                                line: 0
                            }) || null;
                            log.debug("campoColDirectoJournal", campoColDirectoJournal);
                            if(campoColDirectoJournal) campoColDirectoJournal.isDisabled = false;

                            const campoColDirecto = currentRCD.getSublistField({
                                sublistId: 'line',
                                fieldId: 'custcol_ns_ple_rub_met_directo',
                                line: 0
                            }) || null;

                            if (campoColDirecto) {
                                campoColDirecto.isDisabled = false;
                            }
                        }
                        
                    }

                    var columns = seriesSearch.columns;

                    var configRubro = results[0].getValue(columns[0]);
                    var configTipo = results[0].getValue(columns[1]);
                    
                    const codRubro = Number(configRubro);
                    log.debug("codRubro", codRubro)
                    log.debug("configTipo", configTipo)
                    
                    if (configTipo == 1) {
                        currentRCD.setValue({
                            fieldId: 'custpage_ns_rubro_directo',
                            value: codRubro
                        });
                    }
                        
                    return true;
                }
            }

            
            /*****************************************************
             * Filtra y oculta Body Fields del Metodo Directo en las Transacciones por el URET
             * Name : NS RUBROS MÉTODO DIRECTO
             * ID   : custbody_ns_ple_rub_met_directo y custcol_ns_ple_rub_met_directo
             *************************************************** */
            function filtrarByBeforeLoad(scriptContext, serverWidget) {
                const ObjRecord = scriptContext.newRecord;
                const formObj = scriptContext.form;
                const idSubsi = 'subsidiary';
                const campo = 'custbody_ns_ple_rub_met_directo';

                var subsi = ObjRecord.getValue(idSubsi);
                const baserecordtype = ObjRecord.getValue("baserecordtype");
                log.debug("filtrarByBeforeLoad", "filtrarByBeforeLoad");
                log.debug("subsi", subsi);
                log.debug("baserecordtype", baserecordtype);

                if (!subsi) {
                    var campoBody = formObj.getField(campo);
                    log.debug("283 - campoBody", campoBody);
                    if(campoBody) campoBody.updateDisplayType({ displayType: serverWidget.FieldDisplayType.HIDDEN });
                    if (formObj.getSublist({ id: 'item' })) {
                        log.debug("TIENE ITEM", "Se procede a ocultar")
                        var campoColumn = formObj.getSublist({ id: 'item' }).getField({ id: 'custcol_ns_ple_rub_met_directo' });
                        if (JSON.stringify(campoColumn) != '{}') campoColumn.updateDisplayType({
                            displayType: serverWidget.FieldDisplayType.HIDDEN
                        });
                    }
                    if (formObj.getSublist({ id: 'line' })) {
                        log.debug("TIENE LINE", "Se procede a ocultar")
                        var campoColumn = formObj.getSublist({ id: 'line' }).getField({ id: 'custcol_ns_ple_rub_met_directo' });
                        if (JSON.stringify(campoColumn) != '{}') campoColumn.updateDisplayType({
                            displayType: serverWidget.FieldDisplayType.HIDDEN
                        });
                    }
                    return true;
                    
                } else {
                    var campoBody = formObj.getField(campo);
                    log.debug("303 - campoBody", campoBody);
                    var ntype = ObjRecord.getValue('ntype');

                    log.debug("VALORES User event", subsi + " - " +  ntype);
                    if (!ntype) {
                        return;
                    }
                    var seriesSearch = search.create({
                        type : "customrecord_ns_config_transacc",
                        filters : [
                            ["custrecord_ns_config_transacc_subsi","is", subsi], "AND",
                            ["custrecord_ns_config_transacc_transac","is", ntype]
                        ],
                        columns : [
                            "custrecord_ns_config_transacc_rubro",
                            "custrecord_ns_config_transacc_tipo"
                        ]
                    });
                    var results = seriesSearch.run().getRange(0, 1);         

                    if(!results ||  !results.length){
                        if(campoBody) campoBody.updateDisplayType({ displayType: serverWidget.FieldDisplayType.HIDDEN });
                        if (formObj.getSublist({ id: 'item' })) {
                            log.debug("TIENE ITEM", "Se procede a ocultar")
                            var campoColumn = formObj.getSublist({ id: 'item' }).getField({ id: 'custcol_ns_ple_rub_met_directo' });
                            if (JSON.stringify(campoColumn) != '{}') campoColumn.updateDisplayType({
                                displayType: serverWidget.FieldDisplayType.HIDDEN
                            });
                        }
                        if (formObj.getSublist({ id: 'line' })) {
                            log.debug("TIENE LINE", "Se procede a ocultar")
                            var campoColumn = formObj.getSublist({ id: 'line' }).getField({ id: 'custcol_ns_ple_rub_met_directo' });
                            if (JSON.stringify(campoColumn) != '{}') campoColumn.updateDisplayType({
                                displayType: serverWidget.FieldDisplayType.HIDDEN
                            });
                        }
                        return true;
                    }else if(baserecordtype == "journalentry"){
                        const columnsJournal = seriesSearch.columns;
                        const configJournal = results[0].getValue(columnsJournal[1]);
                        if (configJournal == 1) {
                            if(campoBody) campoBody.updateDisplayType({ displayType: serverWidget.FieldDisplayType.HIDDEN });
                            if (formObj.getSublist({ id: 'line' })) {
                                log.debug("TIENE LINE", "Se procede a ocultar")
                                var campoColumn = formObj.getSublist({ id: 'line' }).getField({ id: 'custcol_ns_ple_rub_met_directo' });
                                if (JSON.stringify(campoColumn) != '{}') campoColumn.updateDisplayType({
                                    displayType: serverWidget.FieldDisplayType.HIDDEN
                                });
                            }
                            return true;
                        }
                    }

                    var columns = seriesSearch.columns;
                    var configRubro = results[0].getValue(columns[0]);
                    var configTipo = results[0].getValue(columns[1]);

                    if (configRubro && scriptContext.type != 'copy') {
                        ObjRecord.setValue({
                            fieldId: campoBody.id,
                            value: configRubro
                        })
                    }
                    log.debug("VALORES User event 2", configTipo + " - " +  scriptContext.type );
                    switch (Number(configTipo)) {
                        case 1:
                            if (formObj.getSublist({ id: 'item' })) {
                                var campoColumn = formObj.getSublist({ id: 'item' }).getField({ id: 'custcol_ns_ple_rub_met_directo' });
                                if (JSON.stringify(campoColumn) != '{}') campoColumn.updateDisplayType({
                                    displayType: serverWidget.FieldDisplayType.HIDDEN
                                });
                            }
                            
                            if (formObj.getSublist({ id: 'expense' })) {
                                var campoColumn2 = formObj.getSublist({ id: 'expense' }).getField({ id: 'custcol_ns_ple_rub_met_directo' });
                                if (JSON.stringify(campoColumn2) != '{}') campoColumn2.updateDisplayType({
                                    displayType: serverWidget.FieldDisplayType.HIDDEN
                                });
                            }

                            campoBody.isMandatory = true;
                            break;
                        
                        case 2:
                            if (formObj.getSublist({ id: 'item' })) {
                                var campoColumn = formObj.getSublist({ id: 'item' }).getField({ id: 'custcol_ns_ple_rub_met_directo' });
                                if (JSON.stringify(campoColumn) != '{}') campoColumn.updateDisplayType({
                                    displayType: serverWidget.FieldDisplayType.HIDDEN
                                });
                            }
                            
                            if (campoBody) {
                                campoBody.updateDisplayType({ displayType: serverWidget.FieldDisplayType.HIDDEN });
                                ObjRecord.setValue({
                                    fieldId: campoBody.id,
                                    value: ""
                                })
                            }

                            if(baserecordtype != "journalentry"){
                                campoBody.updateDisplayType({ displayType: serverWidget.FieldDisplayType.HIDDEN });
                                ObjRecord.setValue({
                                    fieldId: campoBody.id,
                                    value: ""
                                })
                            }
                            break;
                        case 3:
                            if (formObj.getSublist({ id: 'item' })) {
                                var campoColumn = formObj.getSublist({ id: 'item' }).getField({ id: 'custcol_ns_ple_rub_met_directo' });
                                if (JSON.stringify(campoColumn) != '{}') campoColumn.updateDisplayType({
                                    displayType: serverWidget.FieldDisplayType.HIDDEN
                                });
                            }
                            
                            if (formObj.getSublist({ id: 'expense' })) {
                                var campoColumn2 = formObj.getSublist({ id: 'expense' }).getField({ id: 'custcol_ns_ple_rub_met_directo' });
                                if (JSON.stringify(campoColumn2) != '{}') campoColumn2.updateDisplayType({
                                    displayType: serverWidget.FieldDisplayType.HIDDEN
                                });
                            }
                            if (campoBody) {
                                campoBody.updateDisplayType({ displayType: serverWidget.FieldDisplayType.HIDDEN });
                                ObjRecord.setValue({
                                    fieldId: campoBody.id,
                                    value: ""
                                })
                            }
                            break;
                    }
                }
        
            return true;
            }

            function filtrarByValidateField(scriptContext) {
                var currentRCD = scriptContext.currentRecord;
                var name  = scriptContext.fieldId;
                var sublistName = scriptContext.sublistId;
                const subsidiary = currentRCD.getValue('subsidiary');
                if (!validarFeature(subsidiary, 14)){
                    const campoDirecto = currentRCD.getField({ fieldId: "custbody_ns_ple_rub_met_directo" });
                    if (campoDirecto) {
                        campoDirecto.isMandatory = false;
                        campoDirecto.isDisplay = false;
                    }

                    /*const campoDirectoCol = currentRCD.getSublistField({
                        sublistId: 'line',
                        fieldId: 'custcol_ns_ple_rub_met_directo',
                        line: 0
                    }) || null;
                    if (campoDirectoCol) campoDirectoCol.isDisabled = true;*/
                    return;
                } 

                const baserecordtype = currentRCD.getValue("baserecordtype");

                if (baserecordtype == "vendorprepayment" || baserecordtype == "customerdeposit" || baserecordtype == "creditcardcharge" || baserecordtype == "customerpayment" || baserecordtype == "vendorpayment" || baserecordtype == "check") {
                    if ( name == 'subsidiary') {
                        log.debug("ValidateField ", name)

                        var subsi = currentRCD.getValue('subsidiary');
                        var ntype = currentRCD.getValue('ntype');

                        if(!subsi) return true;

                        const subsidiaria = Number(subsi);
                        const type = Number(ntype);
        
                        log.debug("ntype", type);
                        log.debug("subsidiaria", subsidiaria);
                        
                        const fieldLookUp = search.lookupFields({
                            type: "subsidiary",
                            id: subsidiaria,
                            columns: ["custrecord_ns_ple_anx22_catalogo_ef"]
                        });

                        if (!fieldLookUp.custrecord_ns_ple_anx22_catalogo_ef[0]) {
                            log.error("ERROR", "NO Está configurado el catalogo en la subsidiaria" )
                            return true;
                        }

                        var anexo34Search = search.create({
                            type : "customrecord_ns_ple_anex34_cod_est_finan",
                            filters : [
                                ["custrecord_ns_ple_anex34_est_fin_anex_22","is", fieldLookUp.custrecord_ns_ple_anx22_catalogo_ef[0].value], "AND",
                                ["custrecord_ns_ple_anex34_est_fin_libro","is", "2"], "AND",
                                ["custrecord_ns_ple_anex34_est_fin_subtota","is", false], "AND",
                                ["custrecord_ns_ple_anex34_est_fin_estotal","is", false]
                            ],
                            columns : [
                                "internalid",
                                "name"
                            ]
                        });
                        const anexo34results = anexo34Search.run().getRange(0, 100);
                        log.debug("anexo34results", anexo34results);
        
                        
                        const campoDirecto = currentRCD.getField({ fieldId: "custpage_ns_rubro_directo" });
        
                        log.debug("campoDirecto", campoDirecto);
        
                        campoDirecto.removeSelectOption(null);
        
                        log.debug("anexo34results.length", anexo34results.length);
        
                        for (let i = 0; i < anexo34results.length; i++) {     //Se guarda los id y nombres de los documents obtenidos
                            const idRubro = anexo34results[i].getValue(anexo34Search.columns[0]);
                            const nameRubro = anexo34results[i].getValue(anexo34Search.columns[1]);
                            campoDirecto.insertSelectOption({                    //Se insertan las opciones en el cust page
                                value: idRubro,
                                text: nameRubro
                            })
                        }
                        var seriesSearch = search.create({
                            type : "customrecord_ns_config_transacc",
                            filters : [
                                ["custrecord_ns_config_transacc_subsi","is", subsidiaria], "AND",
                                ["custrecord_ns_config_transacc_transac","is", type]
                            ],
                            columns : [
                                "custrecord_ns_config_transacc_rubro",
                                "custrecord_ns_config_transacc_tipo"
                            ]
                        });
                        var results = seriesSearch.run().getRange(0, 1);
                        log.debug("results", results)

                        if(!results ||  !results.length){
                            log.error("ERROR", "Esa transaccion o subsidiaria no fue configurada en NS EFE - Configuracion Transacciones");
                            campoDirecto.isMandatory = false;
                            campoDirecto.isDisplay = false;
                            return true;
                        }else{
                            var columnsop = seriesSearch.columns;
                            var configTipoop = results[0].getValue(columnsop[1]);
                            if (configTipoop!=1) {
                                campoDirecto.isMandatory = false;
                                campoDirecto.isDisplay = false;
                                return true;
                            }else{
                                campoDirecto.isMandatory = true;
                                campoDirecto.isDisplay = true;
                            }
                        }
                        var columns = seriesSearch.columns;
                        var configRubro = results[0].getValue(columns[0]);
                        var configTipo = results[0].getValue(columns[1]);
                        const codRubro = Number(configRubro);
                        log.debug("codRubro", codRubro)
                        log.debug("configTipo", configTipo)
                        
                        if (configTipo == 1) {
                            currentRCD.setValue({
                                fieldId: 'custpage_ns_rubro_directo',
                                value: codRubro
                            });
                        }
                        
                        return true;
                    }
                }

                if (baserecordtype == "journalentry") {
                    if ( name == 'subsidiary') {
                        
                        var subsi = currentRCD.getValue('subsidiary');
                        var ntype = currentRCD.getValue('ntype');
                        const subsidiaria = Number(subsi);
                        const type = Number(ntype);

                        log.debug("ntype", type);
                        log.debug("subsidiaria", subsidiaria);


                        const campoDirecto = currentRCD.getField({ fieldId: "custpage_ns_rubro_directo" }) || null;
                        log.debug("campoDirecto", campoDirecto);
                        if (campoDirecto == null) { return true}
                        campoDirecto.removeSelectOption(null);
                        
                        
                        //
                        const fieldLookUp = search.lookupFields({
                            type: "subsidiary",
                            id: subsidiaria,
                            columns: ["custrecord_ns_ple_anx22_catalogo_ef"]
                        });

                        if (!fieldLookUp.custrecord_ns_ple_anx22_catalogo_ef[0]) {
                            log.error("ERROR", "NO Está configurado el catalogo en la subsidiaria" )
                            return true;
                        }

                        //
                        var seriesSearch = search.create({
                            type : "customrecord_ns_config_transacc",
                            filters : [
                                ["custrecord_ns_config_transacc_subsi","is", subsidiaria], "AND",
                                ["custrecord_ns_config_transacc_transac","is", type]
                            ],
                            columns : [
                                "custrecord_ns_config_transacc_rubro",
                                "custrecord_ns_config_transacc_tipo"
                            ]
                        });
                        var results = seriesSearch.run().getRange(0, 1);
                        log.debug("results", results)
                        if(!results ||  !results.length){
                            log.error("ERROR", "Esa transaccion o subsidiaria no fue configurada en NS EFE - Configuracion Transacciones");
                            campoDirecto.isMandatory = false;
                            campoDirecto.isVisible = false;
                            return true;
                        }else{
                            const columnsJournal = seriesSearch.columns;
                            const configTipoJournal = results[0].getValue(columnsJournal[1]);
                            if (configTipoJournal == 1) {
                                campoDirecto.isMandatory = true;
                                campoDirecto.isVisible = true;
                            }else{
                                campoDirecto.isMandatory = false;
                                campoDirecto.isVisible = false;
                                return true; 
                            }
                            
                        }
        
                        var columns = seriesSearch.columns;
                        var configRubro = results[0].getValue(columns[0]);
                        var configTipo = results[0].getValue(columns[1]);
                        const codRubro = Number(configRubro);
                        log.debug("codRubro", codRubro)
                        
                        //
                        var anexo34Search = search.create({
                            type : "customrecord_ns_ple_anex34_cod_est_finan",
                            filters : [
                                ["custrecord_ns_ple_anex34_est_fin_anex_22","is", fieldLookUp.custrecord_ns_ple_anx22_catalogo_ef[0].value], "AND",
                                ["custrecord_ns_ple_anex34_est_fin_libro","is", "2"], "AND",
                                ["custrecord_ns_ple_anex34_est_fin_subtota","is", false], "AND",
                                ["custrecord_ns_ple_anex34_est_fin_estotal","is", false]
                            ],
                            columns : [
                                "internalid",
                                "name"
                            ]
                        });
                        const anexo34results = anexo34Search.run().getRange(0, 100);
                        log.debug("anexo34results", anexo34results);
        
                        
                        //
                        for (let i = 0; i < anexo34results.length; i++) {     //Se guarda los id y nombres de los documents obtenidos
                            const idRubro = anexo34results[i].getValue(anexo34Search.columns[0]);
                            const nameRubro = anexo34results[i].getValue(anexo34Search.columns[1]);
                            campoDirecto.insertSelectOption({                    //Se insertan las opciones en el cust page
                                value: idRubro,
                                text: nameRubro
                            })
                        }
                        
                        if (configTipo != 1) {
                            currentRCD.setValue({
                                fieldId: 'custpage_ns_rubro_directo',
                                value: codRubro,
                                ignoreFieldChange: true,
                                forceSyncSourcing: true
                            });
                        }
                        
                        return true;
                    }
        
                    if (sublistName == 'line' && name == 'account') {

                        if (!validarFeature(subsidiary, 14)){
                            const campoDirectoCol = currentRCD.getSublistField({
                                sublistId: 'line',
                                fieldId: 'custpage_ns_col_directo',
                                line: 0
                            }) || null;
                            log.debug("COL", campoDirectoCol)
                            if (campoDirectoCol) campoDirectoCol.isDisabled = true;
                            return;
                        } 
        
                        var subsi = currentRCD.getValue('subsidiary');
                        var ntype = currentRCD.getValue('ntype');
                        const subsidiaria = Number(subsi);
                        const type = Number(ntype);
                        log.debug("ntype", type);
                        log.debug("subsidiaria", subsidiaria);


                        const campoDirecto = currentRCD.getSublistField({
                            sublistId: 'line',
                            fieldId: 'custpage_ns_col_directo',
                            line: 0
                        }) || null;
                        log.debug("campoDirecto", campoDirecto);
                        if (campoDirecto == null) { return true}
                        campoDirecto.removeSelectOption(null);


        
                        const fieldLookUp = search.lookupFields({
                            type: "subsidiary",
                            id: subsidiaria,
                            columns: ["custrecord_ns_ple_anx22_catalogo_ef"]
                        });

                        if (!fieldLookUp.custrecord_ns_ple_anx22_catalogo_ef[0]) {
                            log.error("ERROR", "NO Está configurado el catalogo en la subsidiaria" )
                            return true;
                        }

                        var seriesSearch = search.create({
                            type : "customrecord_ns_config_transacc",
                            filters : [
                                ["custrecord_ns_config_transacc_subsi","is", subsidiaria], "AND",
                                ["custrecord_ns_config_transacc_transac","is", type]
                            ],
                            columns : [
                                "custrecord_ns_config_transacc_rubro",
                                "custrecord_ns_config_transacc_tipo"
                            ]
                        });
                        var results = seriesSearch.run().getRange(0, 1);
                        log.debug("results", results)
                        if(!results ||  !results.length){
                            log.error("ERROR LOGICA 1", "Esa transaccion o subsidiaria no fue configurada en NS EFE - Configuracion Transacciones");
                            campoDirecto.isDisabled = true;
                            log.debug("campoDirecto", campoDirecto);
                            return true;
                        }else{
                            campoDirecto.isDisabled = false;
                        }
        
                        var columns = seriesSearch.columns;
                        var configRubro = results[0].getValue(columns[0]);
                        var configTipo = results[0].getValue(columns[1]);
                        const codRubro = Number(configRubro);
                        log.debug("codRubro", codRubro)

                        //
                        if (configTipo == 1) {
                            campoDirecto.isDisabled = true;
                        }
        
                        var anexo34Search = search.create({
                            type : "customrecord_ns_ple_anex34_cod_est_finan",
                            filters : [
                                ["custrecord_ns_ple_anex34_est_fin_anex_22","is", fieldLookUp.custrecord_ns_ple_anx22_catalogo_ef[0].value], "AND",
                                ["custrecord_ns_ple_anex34_est_fin_libro","is", "2"], "AND",
                                ["custrecord_ns_ple_anex34_est_fin_subtota","is", false], "AND",
                                ["custrecord_ns_ple_anex34_est_fin_estotal","is", false]
                            ],
                            columns : [
                                "internalid",
                                "name"
                            ]
                        });
                        const anexo34results = anexo34Search.run().getRange(0, 100);
                        log.debug("anexo34results", anexo34results);
                        
                        //
                        for (let i = 0; i < anexo34results.length; i++) {     //Se guarda los id y nombres de los documents obtenidos
                            const idRubro = anexo34results[i].getValue(anexo34Search.columns[0]);
                            const nameRubro = anexo34results[i].getValue(anexo34Search.columns[1]);
                            campoDirecto.insertSelectOption({                    //Se insertan las opciones en el cust page
                                value: idRubro,
                                text: nameRubro
                            })
                        }
                        
                        if (configTipo != 1) {
                            currentRCD.setCurrentSublistValue({
                                sublistId: 'line',
                                fieldId: 'custpage_ns_col_directo',
                                value: codRubro,
                                ignoreFieldChange: true,
                                forceSyncSourcing: true
                            });
                        }
                        
                        return true;
                    }
                }
            }

            function verifyByBeforeSubmit(scriptContext) {
                log.debug("beforeSubmit", "beforeSubmit")
                //Se setea el valor del cust page en el campo departmen
                const ObjRecord = scriptContext.newRecord;
                const subsidiaria = ObjRecord.getValue("subsidiary");
                if (!validarFeature(subsidiaria, 14)){
                    return;
                } 

                const getRubro= ObjRecord.getValue(idCustomPage_Rubro);
                const ntype = ObjRecord.getValue('ntype');
                const baserecordtype = ObjRecord.getValue("baserecordtype");
                log.debug({ title: 'Campo Body Submit', details: getRubro });
                log.debug({ title: 'subsidiaria', details: subsidiaria  + " - " + ntype});

                const seriesSearch = search.create({
                    type : "customrecord_ns_config_transacc",
                    filters : [
                        ["custrecord_ns_config_transacc_subsi","is", subsidiaria], "AND",
                        ["custrecord_ns_config_transacc_transac","is", ntype]
                    ],
                    columns : [
                        "custrecord_ns_config_transacc_rubro",
                        "custrecord_ns_config_transacc_tipo"
                    ]
                });
                const results = seriesSearch.run().getRange(0, 1);
                
                if (getRubro) {
                    if (!results || !results.length) {
                        log.debug("NO TIENE CONFIGURACION", results.length)
                        ObjRecord.setValue({
                            fieldId: idRubro,
                            value: ""
                        });
                    }else{
                        log.debug("TIENE CONFIGURACION", results.length)
                        const columnsJournal = seriesSearch.columns;
                        log.debug("results", results)
                        log.debug("results", results.length)
                        const configJournal = results[0].getValue(columnsJournal[1]);
                        if (baserecordtype == "journalentry" && configJournal == 1) {
                            ObjRecord.setValue({
                                fieldId: idRubro,
                                value: getRubro
                            });
                        }else{
                            log.debug("ENTROOOO", getRubro)
                            if (configJournal == 1) {
                                ObjRecord.setValue({
                                    fieldId: idRubro,
                                    value: getRubro
                                });
                            }else{
                                ObjRecord.setValue({
                                    fieldId: idRubro,
                                    value: ""
                                });
                            }
                        }
                        
                    }   
                }

                const columns = seriesSearch.columns;
                log.debug("results", results)
                log.debug("results", results.length)

                const numberItems = ObjRecord.getLineCount({
                    sublistId: 'line'
                });
                log.debug("numberItems", numberItems)

                if (numberItems > 0) {
                    for (let i = 0; i < numberItems ; i++) {

                        const  getColRubro = ObjRecord.getSublistValue({
                            sublistId: 'line',
                            fieldId: 'custpage_ns_col_directo',
                            line: i
                        });
                        log.debug("getColRubro", getColRubro + " - " + i)

                        const  getColRubro2 = ObjRecord.getSublistValue({
                            sublistId: 'line',
                            fieldId: 'custcol_ns_ple_rub_met_directo',
                            line: i
                        });

                    
                        if (!results || !results.length) {
                            log.debug("TAMBIEN", "NULO")
                            if (getColRubro) {
                                ObjRecord.setSublistValue({
                                    sublistId: 'line',
                                    fieldId: 'custcol_ns_ple_rub_met_directo', 
                                    value: "",
                                    ignoreFieldChange: true,
                                    line: i
                                });
                            }
                        }else{

                            // PARA CREAR
                            if (getColRubro) {
                                log.debug("PARA CREAR", getColRubro)
                                const getAccountType = ObjRecord.getSublistValue({
                                    sublistId: 'line',
                                    fieldId: 'accounttype',
                                    line: i
                                });
                                log.debug("getAccountType", getAccountType);
                                const configTipo = results[0].getValue(columns[1]);
                                if (baserecordtype == "journalentry" && configTipo == 1){
                                    ObjRecord.setSublistValue({
                                        sublistId: 'line',
                                        fieldId: 'custcol_ns_ple_rub_met_directo', 
                                        value: "",
                                        ignoreFieldChange: true,
                                        line: i
                                    });

                                }else if (getAccountType == "CredCard" || getAccountType == "Bank") {
                                    ObjRecord.setSublistValue({
                                        sublistId: 'line',
                                        fieldId: 'custcol_ns_ple_rub_met_directo', 
                                        value: getColRubro,
                                        ignoreFieldChange: true,
                                        line: i
                                    });
                                }else{
                                    ObjRecord.setSublistValue({
                                        sublistId: 'line',
                                        fieldId: 'custcol_ns_ple_rub_met_directo', 
                                        value: "",
                                        ignoreFieldChange: true,
                                        line: i
                                    });
                                }
                                
                            }

                            
                            //PARA EDITAR
                            if (getColRubro2) {
                                log.debug("PARA EDITAR", getColRubro2)
                                const getAccountType = ObjRecord.getSublistValue({
                                    sublistId: 'line',
                                    fieldId: 'accounttype',
                                    line: i
                                });
                                log.debug("getAccountType", getAccountType);
                                if (getAccountType != "CredCard" && getAccountType != "Bank") {
                                    ObjRecord.setSublistValue({
                                        sublistId: 'line',
                                        fieldId: 'custcol_ns_ple_rub_met_directo', 
                                        value: "",
                                        ignoreFieldChange: true,
                                        line: i
                                    });
                                }
                                
                            }
                        }
                    
                    }
                    
                }
            }

            function createByBeforeLoad(scriptContext, serverWidget){
                var ObjRecord = scriptContext.newRecord;
                var subsi = ObjRecord.getValue("subsidiary");
                log.debug("subsi createByBeforeLoad", subsi);
                var form = scriptContext.form;
                if (!validarFeature(subsi, 14) && subsi){
                    const campoBody = form.getField('custbody_ns_ple_rub_met_directo');
                    if(campoBody) campoBody.updateDisplayType({ displayType: serverWidget.FieldDisplayType.HIDDEN });
                    if (form.getSublist({ id: 'item' })) {
                        const campoColumn = form.getSublist({ id: 'item' }).getField({ id: 'custcol_ns_ple_rub_met_directo' });
                        if (JSON.stringify(campoColumn) != '{}') campoColumn.updateDisplayType({
                            displayType: serverWidget.FieldDisplayType.HIDDEN
                        });
                    }
                    if (form.getSublist({ id: 'line' })) {
                        const campoColumn = form.getSublist({ id: 'line' }).getField({ id: 'custcol_ns_ple_rub_met_directo' });
                        if (JSON.stringify(campoColumn) != '{}') campoColumn.updateDisplayType({
                            displayType: serverWidget.FieldDisplayType.HIDDEN
                        });
                    }
                    return;
                }

                let baserecordtype = ObjRecord.getValue("baserecordtype");
                var type = scriptContext.type;
                log.debug("beforeLoad", baserecordtype);
                log.debug("subsi", subsi);
                var rubro = form.getField(idRubro);

                if (baserecordtype == "journalentry") {
                    
                    //Se ocultan los campos dependiendo del tipo de ejecucion del cust record
                    if (type == "create") {
                        var rubrolist = form.getSublist({id: 'line'}).getField({id: idCol});
                        var felist  = form.getSublist({id: 'line'})
                        rubro.updateDisplayType({ displayType: serverWidget.FieldDisplayType.HIDDEN });
                        rubrolist.updateDisplayType({ displayType: serverWidget.FieldDisplayType.HIDDEN });
                        //Se crea el cust page
                        var rubro_custpage = form.addField({
                            id: idCustomPage_Rubro,
                            label: 'NS - CP - Flujo de Efectivo',
                            type: serverWidget.FieldType.SELECT
                        });

                        var sublist = felist.addField({
                            id: idCustomPage_Col,
                            label: 'NS - CP - Flujo de Efectivo',
                            type: serverWidget.FieldType.SELECT
                        });

                        //Se agrega al formulario
                        form.insertField({  //Inserta un campo delante de otro campo.
                            field: rubro_custpage,
                            nextfield: metodoPago
                        })
                        form.insertSublist({
                            sublist : sublist,
                            nextsublist : 'custcol_ns_ln_recargo_consumo'
                        });

                        const cpRubro = form.getField(idCustomPage_Rubro);
                        //const cpline = form.getSublist({id: 'line'}).getField({id: idCustomPage_Col});

                        cpRubro.isMandatory = true;
                        //cpline.isMandatory = true;
                    }else if (type == "edit" || type == "copy"){
                        filtrarByBeforeLoad(scriptContext, serverWidget);
                    }
                    
                    
                } 
                else if (baserecordtype == "customerdeposit" || baserecordtype == "vendorprepayment" || 
                         baserecordtype == "creditcardcharge") {
                    //Se ocultan los campos dependiendo del tipo de ejecucion del cust record
                    if (type == "create") {
                        rubro.updateDisplayType({ displayType: serverWidget.FieldDisplayType.HIDDEN });

                        //Se crea el cust page
                        var rubro_custpage = form.addField({
                            id: idCustomPage_Rubro,
                            label: 'NS - CP - Flujo de Efectivo',
                            type: serverWidget.FieldType.SELECT
                        });
                        log.debug("rubro_custpage", rubro_custpage);

                        //Se agrega al formulario
                        form.insertField({  //Inserta un campo delante de otro campo.
                            field: rubro_custpage,
                            nextfield: metodoPago
                        })

                        const cpRubro = form.getField(idCustomPage_Rubro);
                        cpRubro.isMandatory = true;


                        if (baserecordtype == "creditcardcharge") {
                            var rubrolist = form.getSublist({id: 'item'}).getField({id: idCol});
                            rubrolist.updateDisplayType({ displayType: serverWidget.FieldDisplayType.HIDDEN });
                        }


                    }else if (type == "edit" || type == "copy"){
                        filtrarByBeforeLoad(scriptContext, serverWidget);
                    }
                    

                }
                else{
                    
                    //Se ocultan los campos dependiendo del tipo de ejecucion del cust record
                    if (type == "create") {
                        filtrarByBeforeLoad(scriptContext, serverWidget);
                        //rubro.updateDisplayType({ displayType: serverWidget.FieldDisplayType.HIDDEN });

                        //Se crea el cust page
                        var rubro_custpage = form.addField({
                            id: idCustomPage_Rubro,
                            label: 'NS - CP - Flujo de Efectivo',
                            type: serverWidget.FieldType.SELECT
                        });
                        log.debug("rubro_custpage", rubro_custpage);

                        //Se agrega al formulario
                        form.insertField({  //Inserta un campo delante de otro campo.
                            field: rubro_custpage,
                            nextfield: metodoPago
                        })

                        rubro_custpage.updateDisplayType({
                            displayType: serverWidget.FieldDisplayType.NODISPLAY
                        });


                    }else if (type == "edit" || type == "copy"){
                        filtrarByBeforeLoad(scriptContext, serverWidget);
                    }
                }
            }

            let validarFeature = (subsidiary, idFeature) => {

                try {
    
                    if (subsidiary == null || subsidiary == '')
                        return false;
    
                    var filtros = new Array();
                    filtros[0] = search.createFilter({
                        name: 'isinactive',
                        operator: 'is',
                        values: ['F']
                    });
                    filtros[1] = search.createFilter({
                        name: 'internalid',
                        operator: 'is',
                        values: idFeature
                    });
                    filtros[2] = search.createFilter({
                        name: 'custrecord_ns_feature_subsidiary',
                        operator: 'anyof',
                        values: subsidiary
                    });
                    var searchFeatures = search.create({
                        type: "customrecord_ns_features",
                        filters: filtros,
                        columns: ['internalid']
                    });
                    resultSearchFeatures = searchFeatures.run().getRange({
                        start: 0,
                        end: 10
                    });
                    if (resultSearchFeatures.length != null && resultSearchFeatures.length > 0) {
                        return true;
                    }
    
                } catch (e) {
                    log.error('NS - Error - validarFeature', e);
                }
    
                return false;
    
            }
            
            return {
            filtrarByBeforeLoad: filtrarByBeforeLoad,
            filtrarByFieldChanged: filtrarByFieldChanged,
            filtrarByValidateField: filtrarByValidateField,
            verifyByBeforeSubmit: verifyByBeforeSubmit,
            createByBeforeLoad: createByBeforeLoad
            };
        });