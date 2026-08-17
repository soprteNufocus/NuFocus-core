/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 * @NModuleScope SameAccount
 */
define([`N/record`],

function(record) {
   
    /**
     * Function definition to be triggered before record is loaded.
     *
     * @param {Object} scriptContext
     * @param {Record} scriptContext.rec - New record
     * @param {string} scriptContext.type - Trigger type
     * @param {Form} scriptContext.form - Current form
     * @Since 2015.2
     */
    function beforeLoad(scriptContext) {
    }

    /**
     * Function definition to be triggered before record is loaded.
     *
     * @param {Object} scriptContext
     * @param {Record} scriptContext.rec - New record
     * @param {Record} scriptContext.oldRecord - Old record
     * @param {string} scriptContext.type - Trigger type
     * @Since 2015.2
     */
    function beforeSubmit(scriptContext) {
    }

    /**
     * Function definition to be triggered before record is loaded.
     *
     * @param {Object} scriptContext
     * @param {Record} scriptContext.rec - New record
     * @param {Record} scriptContext.oldRecord - Old record
     * @param {string} scriptContext.type - Trigger type
     * @Since 2015.2
     */
    function afterSubmit(scriptContext) {

        try
        {
            let recId = scriptContext.newRecord.id;
            log.debug(`48.`,`recId: ${recId}`);

            if (!isEmpty(recId))
            {
                let recType = scriptContext.newRecord.type;
                log.debug(`53.`,`recType: ${recType}`);

                let rec = record.load({
                    type: recType,
                    id: recId,
                    isDynamic: false,
                });
                log.debug(`60.`,`rec: ${JSON.stringify(rec)}`);
                if (!isEmpty(rec))
                {
                    let total = rec.getValue({
                        fieldId: `total`
                    });
                    log.debug(`66.`,`total: ${total}`);

                    if (!isEmpty(total) && total > 0.00)
                    {
                        let importeEnLetras = getNumeroEnLetras(total);
                        log.debug(`71.`,`importeEnLetras: ${importeEnLetras}`);

                        if (!isEmpty(importeEnLetras))
                        {
                            rec.setValue({
                                fieldId: `custbody_ptly_importe_en_letras`,
                                value: importeEnLetras
                            });

                            rec.save();
                        }
                    }
                }
            }
        }
        catch(e)
        {
            log.error(`78`,`Excepción - Detalle: ${JSON.stringify(e)}`);
        }

    }

    let getNumeroEnLetras = (numero) => {

        if (!isEmpty(numero)) {
    
            let partes = numero.toString().split(`.`);
            let parteEntera = partes[0];
            let parteDecimal = partes[1];
            let parteEnteraLetras = ``;
            log.debug(`101`,`parteDecimal: ${parteDecimal} - parteDecimal.length: ${parteDecimal.length}`);
            //Convierto la parte entera en letras
            parteEnteraLetras = getNumberLiteral(parteEntera);
            // le hago un TRIM a la parte entera en letras
            parteEnteraLetras = parteEnteraLetras.replace(/^\s*|\s*$/g, ``);
    
            if (isEmpty(parteDecimal))
                parteDecimal = `00`;

            if (parteDecimal.length == 1)
                parteDecimal = `${parteDecimal}0`;

            let numeroEnLetras = `${parteEnteraLetras} con ${parteDecimal}`;
    
            // dejo toda la palabra en mayusculas
            numeroEnLetras = numeroEnLetras.toUpperCase();
    
            // le agrego MN (Moneda Nacional) al final
            numeroEnLetras = `${numeroEnLetras}/100`;
    
            return numeroEnLetras;
        }
    
        return null;
    }
    
    let getNumberLiteral = (n) =>{
    
        let m0,
        cm,
        dm,
        um,
        cmi,
        dmi,
        umi,
        ce,
        de,
        un,
        hlp,
        decimal;
    
        if (isNaN(n)) {
    
            alert(`La Cantidad debe ser un valor NumÃ©rico.`);
            return null;
        }
        m0 = parseInt(n / 1000000000000);
        rm0 = n % 1000000000000;
        m1 = parseInt(rm0 / 100000000000);
        rm1 = rm0 % 100000000000;
        m2 = parseInt(rm1 / 10000000000);
        rm2 = rm1 % 10000000000;
        m3 = parseInt(rm2 / 1000000000);
        rm3 = rm2 % 1000000000;
        cm = parseInt(rm3 / 100000000);
        r1 = rm3 % 100000000;
        dm = parseInt(r1 / 10000000);
        r2 = r1 % 10000000;
        um = parseInt(r2 / 1000000);
        r3 = r2 % 1000000;
        cmi = parseInt(r3 / 100000);
        r4 = r3 % 100000;
        dmi = parseInt(r4 / 10000);
        r5 = r4 % 10000;
        umi = parseInt(r5 / 1000);
        r6 = r5 % 1000;
        ce = parseInt(r6 / 100);
        r7 = r6 % 100;
        de = parseInt(r7 / 10);
        r8 = r7 % 10;
        un = parseInt(r8 / 1);
    
        //r9=r8%1;
        999123456789
        if (n < 1000000000000 && n >= 1000000000) {
    
            tmp = n.toString();
            s = tmp.length;
            tmp1 = tmp.slice(0, s - 9)
                tmp2 = tmp.slice(s - 9, s);
    
            tmpn1 = getNumberLiteral(tmp1);
            tmpn2 = getNumberLiteral(tmp2);
    
            if (tmpn1.indexOf(`Un`) >= 0)
                pred = ` BILLÃ“N `;
            else
                pred = ` BILLONES `;
    
            return tmpn1 + pred + tmpn2;
        }
    
        if (n < 10000000000 && n >= 1000000) {
    
            mldata = letras(cm, dm, um);
            hlp = mldata.replace(`UN`, `*`);
            if (hlp.indexOf(`*`) < 0 || hlp.indexOf(`*`) > 3) {
    
                mldata = mldata.replace(`UNO`, `UN`);
                mldata += ` MILLONES `;
            } else
                mldata = `UN MILLÃ“N `;
    
            mdata = letras(cmi, dmi, umi);
            cdata = letras(ce, de, un);
    
            if (mdata != `	`) {
                if (n == 1000000)
                    mdata = mdata.replace(`UNO`, `UN`) + `DE`;
                else
                    mdata = mdata.replace(`UNO`, `UN`) + ` MIL `;
            }
    
            return (mldata + mdata + cdata);
        }
        if (n < 1000000 && n >= 1000) {
    
            mdata = letras(cmi, dmi, umi);
            cdata = letras(ce, de, un);
            hlp = mdata.replace(`UN`, `*`);
            if (hlp.indexOf(`*`) < 0 || hlp.indexOf(`*`) > 3) {
    
                mdata = mdata.replace(`UNO`, `UN`);
                return (mdata + ` MIL ` + cdata);
            } else
                return (`UN MIL ` + cdata);
        }
        if (n < 1000 && n >= 1)
            return (letras(ce, de, un));
    
        if (n == 0)
            return ` CERO`;
    
        return `NO DISPONIBLE`
    }
    
    let letras = (c, d, u) => {
    
        let centenas,
        decenas,
        decom;
        let lc = ``;
        let ld = ``;
        let lu = ``;
        centenas = eval(c);
        decenas = eval(d);
        decom = eval(u);
    
        switch (centenas) {
    
        case 0:
            lc = ``;
            break;
        case 1: {
                if (decenas == 0 && decom == 0)
                    lc = `CIEN`;
                else
                    lc = `CIENTO `;
            }
            break;
        case 2:
            lc = `DOSCIENTOS `;
            break;
        case 3:
            lc = `TRESCIENTOS `;
            break;
        case 4:
            lc = `CUATROCIENTOS `;
            break;
        case 5:
            lc = `QUINIENTOS `;
            break;
        case 6:
            lc = `SEISCIENTOS `;
            break;
        case 7:
            lc = `SETECIENTOS `;
            break;
        case 8:
            lc = `OCHOCIENTOS `;
            break;
        case 9:
            lc = `NOVECIENTOS `;
            break;
        }
    
        switch (decenas) {
    
        case 0:
            ld = ``;
            break;
        case 1: {
                switch (decom) {
    
                case 0:
                    ld = `DIEZ`;
                    break;
                case 1:
                    ld = `ONCE`;
                    break;
                case 2:
                    ld = `DOCE`;
                    break;
                case 3:
                    ld = `TRECE`;
                    break;
                case 4:
                    ld = `CATORCE`;
                    break;
                case 5:
                    ld = `QUINCE`;
                    break;
                case 6:
                    ld = `DIECISEIS`;
                    break;
                case 7:
                    ld = `DIECISIETE`;
                    break;
                case 8:
                    ld = `DIECIOCHO`;
                    break;
                case 9:
                    ld = `DIECINUEVE`;
                    break;
                }
            }
            break;
        case 2:
            ld = `VEINTE`;
            break;
        case 3:
            ld = `TREINTA`;
            break;
        case 4:
            ld = `CUARENTA`;
            break;
        case 5:
            ld = `CINCUENTA`;
            break;
        case 6:
            ld = `SESENTA`;
            break;
        case 7:
            ld = `SETENTA`;
            break;
        case 8:
            ld = `OCHENTA`;
            break;
        case 9:
            ld = `NOVENTA`;
            break;
        }
        switch (decom) {
    
        case 0:
            lu = ``;
            break;
        case 1:
            lu = `UN`;
            break;
        case 2:
            lu = `DOS`;
            break;
        case 3:
            lu = `TRES`;
            break;
        case 4:
            lu = `CUATRO`;
            break;
        case 5:
            lu = `CINCO`;
            break;
        case 6:
            lu = `SEIS`;
            break;
        case 7:
            lu = `SIETE`;
            break;
        case 8:
            lu = `OCHO`;
            break;
        case 9:
            lu = `NUEVE`;
            break;
        }
    
        if (decenas == 1) {
    
            return lc + ld;
        }
        if (decenas == 0 || decom == 0) {
    
            return lc + ld + lu;
        } else {
    
            if (decenas == 2) {
    
                ld = `VEINTI`;
                return lc + ld + lu.toLowerCase();
            } else {
    
                return lc + ld + ` Y ` + lu
            }
        }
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
        afterSubmit: afterSubmit
    };
    
});
